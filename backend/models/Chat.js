const mongoose = require('mongoose');

const entrySchema = new mongoose.Schema({
  originalText: { type: String, required: true },
  translatedText: { type: String, required: true },
  targetLanguage: { type: String, required: true },
  targetLanguageName: { type: String, required: true },
  ttsSettings: {
    volume: { type: Number, default: 1 },
    rate: { type: Number, default: 1 },
    pitch: { type: Number, default: 1 }
  },
  playCount: { type: Number, default: 0 },
  timestamp: { type: Date, default: Date.now }
});

const chatSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, default: 'New Session' },
  entries: [entrySchema],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

chatSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  if (this.entries.length > 0 && this.title === 'New Session') {
    const t = this.entries[0].originalText;
    this.title = t.length > 45 ? t.slice(0, 45) + '…' : t;
  }
  next();
});

module.exports = mongoose.model('Chat', chatSchema);
