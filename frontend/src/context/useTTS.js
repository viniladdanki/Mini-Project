import { useState, useRef, useCallback, useEffect } from 'react';
import axios from 'axios';

export const useTTS = () => {
  const [state, setState] = useState('idle'); // idle | loading | speaking | paused
  const [activeId, setActiveId] = useState(null);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);
  const progressIntervalRef = useRef(null);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (audioRef.current) { audioRef.current.pause(); audioRef.current = null; }
      clearInterval(progressIntervalRef.current);
    };
  }, []);

  const clearAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    clearInterval(progressIntervalRef.current);
  }, []);

  // Play audio from base64 MP3 string (already fetched during translation)
  const playBase64 = useCallback((base64, settings, id) => {
    clearAudio();

    if (activeId === id && state === 'speaking') {
      setState('idle'); setActiveId(null); setProgress(0); return;
    }

    setState('loading');
    setActiveId(id);
    setProgress(0);

    const audio = new Audio(`data:audio/mp3;base64,${base64}`);
    audio.volume = settings?.volume ?? 1;
    // Note: playbackRate controls speed (maps to TTS rate)
    audio.playbackRate = Math.min(Math.max(settings?.rate ?? 1, 0.5), 2);
    audioRef.current = audio;

    audio.onloadeddata = () => setState('speaking');

    audio.ontimeupdate = () => {
      if (audio.duration) {
        setProgress((audio.currentTime / audio.duration) * 100);
      }
    };

    audio.onended = () => {
      clearInterval(progressIntervalRef.current);
      setProgress(100);
      setTimeout(() => { setState('idle'); setActiveId(null); setProgress(0); }, 500);
    };

    audio.onerror = () => {
      console.error('Audio playback error');
      setState('idle'); setActiveId(null); setProgress(0);
    };

    audio.play().catch(err => {
      console.error('Play failed:', err);
      setState('idle'); setActiveId(null); setProgress(0);
    });
  }, [activeId, state, clearAudio]);

  // Fetch audio from backend then play (used when replaying from history)
  const speak = useCallback(async (text, targetLanguage, settings, id, existingBase64 = null) => {
    clearAudio();

    if (activeId === id && state === 'speaking') {
      setState('idle'); setActiveId(null); setProgress(0); return;
    }

    setState('loading');
    setActiveId(id);
    setProgress(0);

    try {
      let base64 = existingBase64;

      // If no pre-fetched audio, request from backend
      if (!base64) {
        const res = await axios.post('/api/translate/tts', { text, targetLanguage });
        base64 = res.data.audioBase64;
      }

      const audio = new Audio(`data:audio/mp3;base64,${base64}`);
      audio.volume = settings?.volume ?? 1;
      audio.playbackRate = Math.min(Math.max(settings?.rate ?? 1, 0.5), 2);
      audioRef.current = audio;

      audio.onloadeddata = () => setState('speaking');

      audio.ontimeupdate = () => {
        if (audio.duration) {
          setProgress((audio.currentTime / audio.duration) * 100);
        }
      };

      audio.onended = () => {
        setProgress(100);
        setTimeout(() => { setState('idle'); setActiveId(null); setProgress(0); }, 500);
      };

      audio.onerror = () => {
        setState('idle'); setActiveId(null); setProgress(0);
      };

      await audio.play();
    } catch (err) {
      console.error('TTS speak error:', err);
      setState('idle'); setActiveId(null); setProgress(0);
    }
  }, [activeId, state, clearAudio]);

  const pause = useCallback(() => {
    if (audioRef.current && state === 'speaking') {
      audioRef.current.pause();
      setState('paused');
    }
  }, [state]);

  const resume = useCallback(() => {
    if (audioRef.current && state === 'paused') {
      audioRef.current.play();
      setState('speaking');
    }
  }, [state]);

  const stop = useCallback(() => {
    clearAudio();
    setState('idle'); setActiveId(null); setProgress(0);
  }, [clearAudio]);

  return { state, activeId, progress, speak, playBase64, pause, resume, stop };
};