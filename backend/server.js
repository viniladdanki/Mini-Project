require('dotenv').config();
console.log('JWT_SECRET:', process.env.JWT_SECRET);
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '10kb' }));
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, max: 150 }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/translate', require('./routes/translate'));
app.use('/api/chats', require('./routes/chats'));
app.get('/api/health', (_, res) => res.json({ status: 'OK' }));

app.use((err, req, res, next) => res.status(500).json({ message: err.message }));

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/vaakai')
  .then(() => { console.log('MongoDB connected'); app.listen(PORT, () => console.log(`Server on :${PORT}`)); })
  .catch(e => { console.error(' MongoDB error:', e.message); process.exit(1); });
