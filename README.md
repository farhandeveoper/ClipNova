# ClipNova
Paste a YouTube link or upload a video file and get ranked vertical, portrait, or square short clips with synced `.srt` captions. ClipNova uses the bundled AI YouTube Shorts Generator for downloading, long-video transcription, highlight ranking, and clip rendering.

## Prerequisites (Windows)

- Node.js 18+
- Python 3.10–3.12 with the Python Launcher (`py`)
- FFmpeg (`winget install Gyan.FFmpeg`)
- Optional: Gemini or OpenAI API key for LLM highlight ranking (falls back to offline heuristic scoring without a key)

Install the Python generator dependencies:

```powershell
cd AI-Youtube-Shorts-Generator
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt -r requirements-local.txt
Copy-Item .env.example .env
```

Edit `AI-Youtube-Shorts-Generator/.env` to configure LLM highlight ranking (`LLM_PROVIDER=gemini` with `GEMINI_API_KEY=...`, or `LLM_PROVIDER=openai` with `OPENAI_API_KEY=...`). Without an API key, offline transcript scoring is used automatically.

## Run

Terminal 1 (Backend on `http://localhost:5000`):
```powershell
cd backend
npm install
npm start
```

Terminal 2 (Frontend on `http://localhost:5173`):
```powershell
cd frontend
npm install
npm run dev
```

## Features

- User accounts with persistent workspaces and project history
- YouTube URL (watch, Shorts, Live) and direct video upload (MP4, MOV, MKV, WebM, AVI, M4V up to 3 GB)
- Background processing queue with live progress tracking, cancellation, and retry
- Configurable clip count, aspect ratio (`9:16`, `4:5`, `1:1`), and language (`auto`, `en`, `hi`)
- Range-streamed clip preview, individual MP4 & `.srt` caption downloads, and one-click ZIP export
- Automatic 7-day media retention cleanup (`JOB_TTL_HOURS` configurable in `backend/.env`)

Use only videos you own or have permission to use.
