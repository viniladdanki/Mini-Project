const express = require('express');
const { protect } = require('../middleware/auth');
const Chat = require('../models/Chat');
const router = express.Router();

router.get('/', protect, async (req, res) => {
  try {
    const chats = await Chat.find({ userId: req.user._id })
      .select('title createdAt updatedAt entries')
      .sort({ updatedAt: -1 });
    res.json({ chats });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, userId: req.user._id });
    if (!chat) return res.status(404).json({ message: 'Session not found.' });
    res.json({ chat });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post('/', protect, async (req, res) => {
  try {
    const chat = await Chat.create({ userId: req.user._id, entries: [], title: 'New Session' });
    res.status(201).json({ chat });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.put('/:id/title', protect, async (req, res) => {
  try {
    const chat = await Chat.findOneAndUpdate(
      { _id: req.params.id, userId: req.user._id },
      { title: req.body.title },
      { new: true }
    );
    if (!chat) return res.status(404).json({ message: 'Session not found.' });
    res.json({ chat });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    const chat = await Chat.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
    if (!chat) return res.status(404).json({ message: 'Session not found.' });
    res.json({ message: 'Session deleted.' });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

module.exports = router;
