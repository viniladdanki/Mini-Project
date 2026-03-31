# VaakAI — Translate & Speak Indian Languages

A full-stack **Text-to-Speech first** translation app. Type English → get translation in any Indian language → it speaks aloud **automatically**.

---

## Core TTS Features

- 🔊 **Auto-plays** spoken translation immediately after translating
- ⏯ **Play / Pause / Stop** controls on every translation card
- ⚡ **Speed control** (0.5× – 2×) per session and saved per user
- 🔊 **Volume control** (0% – 100%)
- 🎵 **Pitch control** (0 – 2)
- 📊 **Waveform visualizer** animates while speaking
- 📈 **Progress bar** shows playback position
- 🔁 **Restart** any card from the beginning
- 🔇 **Auto-play toggle** (on/off per session)
- 💾 **Preferences saved** to MongoDB per user

---

## Tech Stack

| Layer      | Technology |
|------------|------------|
| Frontend   | React 18, React Router v6, Axios |
| TTS Engine | Web Speech API (browser-native, free) |
| Backend    | Express.js + Node.js |
| Database   | MongoDB + Mongoose |
| Auth       | JWT + bcrypt |
| Translation| @vitalets/google-translate-api |

---

## Setup

### 1. Install dependencies

```bash
cd vaakAI/backend && npm install
cd ../frontend && npm install
```

### 2. Configure backend

```bash
cd backend
cp .env.example .env
# Edit .env: set MONGODB_URI and JWT_SECRET
```

### 3. Run

```bash
# Terminal 1 - Backend
cd backend && npm run dev

# Terminal 2 - Frontend
cd frontend && npm start
```

App → http://localhost:3000

---

## Supported Languages

| Code | Language  | Script   | BCP-47 |
|------|-----------|----------|--------|
| te   | Telugu    | తెలుగు   | te-IN  |
| hi   | Hindi     | हिन्दी    | hi-IN  |
| ta   | Tamil     | தமிழ்    | ta-IN  |
| kn   | Kannada   | ಕನ್ನಡ    | kn-IN  |
| ml   | Malayalam | മലയാളം   | ml-IN  |
| bn   | Bengali   | বাংলা    | bn-IN  |
| mr   | Marathi   | मराठी    | mr-IN  |
| gu   | Gujarati  | ગુજરાતી  | gu-IN  |
| pa   | Punjabi   | ਪੰਜਾਬੀ   | pa-IN  |
| ur   | Urdu      | اردو     | ur-PK  |

---

## API Endpoints

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Login → JWT |
| GET | `/api/auth/me` | Current user |
| PUT | `/api/auth/tts-settings` | Save TTS prefs |

### Translate (protected)
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/translate` | Translate + save |
| GET | `/api/translate/languages` | List languages |
| POST | `/api/translate/:chatId/entries/:entryId/play` | Increment play count |

### Sessions (protected)
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/chats` | All sessions |
| GET | `/api/chats/:id` | One session |
| POST | `/api/chats` | New session |
| PUT | `/api/chats/:id/title` | Rename |
| DELETE | `/api/chats/:id` | Delete |

---

## TTS Notes

The app uses the **Web Speech API** (`SpeechSynthesis`) which is built into modern browsers (Chrome, Edge, Safari). For Indian language voices:
- **Chrome on Android** — best Indian language voice support
- **Chrome on Windows/Mac** — good support with installed language packs
- **Safari on iOS/macOS** — supports many Indian languages natively

If a specific voice isn't available, the browser falls back to its default voice with the translated text still spoken.
