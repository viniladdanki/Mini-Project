const express = require('express');
const { protect } = require('../middleware/auth');
const Chat = require('../models/Chat');
const https = require('https');
const http = require('http');
const router = express.Router();

const LANGUAGES = {
  te: 'Telugu', hi: 'Hindi', ta: 'Tamil', kn: 'Kannada',
  ml: 'Malayalam', bn: 'Bengali', mr: 'Marathi', gu: 'Gujarati',
  pa: 'Punjabi', ur: 'Urdu'
};

const LOCALE_MAP = {
  te: 'te-IN', hi: 'hi-IN', ta: 'ta-IN', kn: 'kn-IN',
  ml: 'ml-IN', bn: 'bn-IN', mr: 'mr-IN', gu: 'gu-IN',
  pa: 'pa-IN', ur: 'ur-PK'
};

function fetchAudio(url, redirects = 5) {
  return new Promise((resolve, reject) => {
    if (redirects === 0) return reject(new Error('Too many redirects'));
    const client = url.startsWith('https') ? https : http;
    const req = client.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
        'Referer': 'https://translate.google.com/',
        'Accept': '*/*'
      }
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return fetchAudio(res.headers.location, redirects - 1).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode}`));
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    });
    req.on('error', reject);
    req.setTimeout(10000, () => { req.destroy(); reject(new Error('Timeout')); });
  });
}

async function generateTTS(text, langCode) {
  const MAX_CHUNK = 180;
  const chunks = [];
  if (text.length <= MAX_CHUNK) {
    chunks.push(text);
  } else {
    const sentences = text.match(/[^.!?।\n]+[.!?।\n]*/g) || [text];
    let current = '';
    for (const s of sentences) {
      if ((current + s).length > MAX_CHUNK) {
        if (current) chunks.push(current.trim());
        current = s;
      } else { current += s; }
    }
    if (current.trim()) chunks.push(current.trim());
  }

  const audioBuffers = [];
  for (const chunk of chunks) {
    const encoded = encodeURIComponent(chunk);
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encoded}&tl=${langCode}&client=tw-ob&ttsspeed=1`;
    const buf = await fetchAudio(url);
    audioBuffers.push(buf);
  }
  return Buffer.concat(audioBuffers);
}

router.get('/languages', protect, (req, res) => {
  const langs = Object.entries(LANGUAGES).map(([code, name]) => ({
    code, name, locale: LOCALE_MAP[code]
  }));
  res.json({ languages: langs });
});

router.post('/', protect, async (req, res) => {
  try {
    const { text, targetLanguage, chatId, ttsSettings = {} } = req.body;
    if (!text?.trim()) return res.status(400).json({ message: 'Text is required.' });
    if (!LANGUAGES[targetLanguage]) return res.status(400).json({ message: 'Unsupported language.' });

    let translatedText;
    try {
      const { translate } = await import('google-translate-api-x');
      const result = await translate(text.trim(), { to: targetLanguage });
      translatedText = result.text;
    } catch (err) {
      console.error('Translation error:', err.message);
      return res.status(502).json({ message: 'Translation service unavailable. Please try again.' });
    }

    let audioBase64 = null;
    try {
      const langCode = LOCALE_MAP[targetLanguage]?.split('-')[0] || targetLanguage;
      const audioBuffer = await generateTTS(translatedText, langCode);
      audioBase64 = audioBuffer.toString('base64');
    } catch (err) {
      console.error('TTS error:', err.message);
    }

    const entry = {
      originalText: text.trim(),
      translatedText,
      targetLanguage,
      targetLanguageName: LANGUAGES[targetLanguage],
      ttsSettings: {
        volume: ttsSettings.volume ?? 1,
        rate: ttsSettings.rate ?? 1,
        pitch: ttsSettings.pitch ?? 1
      }
    };

    let chat;
    if (chatId) {
      chat = await Chat.findOneAndUpdate(
        { _id: chatId, userId: req.user._id },
        { $push: { entries: entry }, updatedAt: new Date() },
        { new: true }
      );
      if (!chat) return res.status(404).json({ message: 'Session not found.' });
    } else {
      chat = new Chat({ userId: req.user._id, entries: [entry] });
      const t = text.trim();
      chat.title = t.length > 45 ? t.slice(0, 45) + '…' : t;
      await chat.save();
    }

    const saved = chat.entries[chat.entries.length - 1];
    res.json({
      chatId: chat._id,
      chatTitle: chat.title,
      entry: {
        ...saved.toObject(),
        locale: LOCALE_MAP[targetLanguage],
        audioBase64   
      }
    });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/tts', protect, async (req, res) => {
  try {
    const { text, targetLanguage } = req.body;
    if (!text || !targetLanguage) return res.status(400).json({ message: 'text and targetLanguage required.' });
    const langCode = LOCALE_MAP[targetLanguage]?.split('-')[0] || targetLanguage;
    const audioBuffer = await generateTTS(text, langCode);
    res.json({ audioBase64: audioBuffer.toString('base64') });
  } catch (e) { res.status(500).json({ message: 'TTS failed: ' + e.message }); }
});

router.post('/:chatId/entries/:entryId/play', protect, async (req, res) => {
  try {
    await Chat.updateOne(
      { _id: req.params.chatId, userId: req.user._id, 'entries._id': req.params.entryId },
      { $inc: { 'entries.$.playCount': 1 } }
    );
    res.json({ ok: true });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;