const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const router = express.Router();

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
const userPayload = (u) => ({ id: u._id, name: u.name, email: u.email, ttsSettings: u.ttsSettings });

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: 'All fields are required.' });
    if (await User.findOne({ email })) return res.status(400).json({ message: 'Email already registered.' });
    const user = await User.create({ name, email, password });
    res.status(201).json({ token: sign(user._id), user: userPayload(user) });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required.' });
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) return res.status(401).json({ message: 'Invalid credentials.' });
    res.json({ token: sign(user._id), user: userPayload(user) });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/me', protect, (req, res) => res.json({ user: userPayload(req.user) }));

router.put('/tts-settings', protect, async (req, res) => {
  try {
    const { defaultLanguage, volume, rate, pitch, autoPlay } = req.body;
    const user = await User.findByIdAndUpdate(req.user._id, { ttsSettings: { defaultLanguage, volume, rate, pitch, autoPlay } }, { new: true });
    res.json({ ttsSettings: user.ttsSettings });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;
