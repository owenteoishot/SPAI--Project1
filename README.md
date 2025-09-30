# SPAI Charades — Frontend + Minimal Backend

Status (fact-checked)
- A React (Vite) frontend and a minimal Node WebSocket backend scaffold exist in the repo.
- Server dependencies (express, ws, uuid) were installed and a mock backend (`server/index.js`) was started; health endpoint verified at `GET /health`.
- MediaPipe Pose is loaded at runtime from CDN in `src/hooks/usePoseDetector.ts` (dynamic import). A TypeScript shim `src/global.d.ts` exists to suppress type warnings.
- A gamified UI and SPAI styling were added (`src/styles.css`) and a GamePanel component was added (`src/components/GamePanel.tsx`).
- `.gitignore` was created to avoid committing node_modules and build artifacts.

Quick summary (for teammates)
- Client: React 18 + Vite
  - Entry: `src/main.tsx`
  - Top-level: `src/App.tsx`
  - Components:
    - `src/components/Webcam.tsx` — camera stream, exposes HTMLVideoElement
    - `src/components/PoseOverlay.tsx` — draws landmarks/skeleton
- `src/components/GamePanel.tsx` — gamified controls and status panel: big timer, start/stop controls, current guess + recent guesses; emits `spai:round_start`, `spai:round_stop`, `spai:round_end`
  - Hooks:
    - `src/hooks/usePoseDetector.ts` — dynamically loads MediaPipe Pose (CDN) and returns normalized keypoints `[x,y,score,...]`
    - `src/hooks/useWebSocket.ts` — manages WS connection (throttled sends ~10 FPS), auto-reconnect, `sendPoseFrame`
  - Styles: `src/styles.css` (gamified SPAI theme: red accent, bold black SPAI label)
  - Type shim: `src/global.d.ts`

- Server: Node + Express + ws (mock)
  - `server/index.js` — minimal server and WebSocket; creates session UUID on connect; responds to `pose_frame` messages with demo guesses/status periodically.
  - Health endpoint available: `GET http://localhost:3000/health` returns `{ status: "ok", time: ... }`

How to run locally (current working commands)
1. (If not already installed) install dependencies
   npm install
2. Start server (WebSocket + health endpoint)
   npm run dev:server
   - server listens on port 3000 by default (ws://localhost:3000)
3. Start client (Vite)
   npm run dev:client
   - Vite may pick the first available port (5173 or next free port such as 5174); check the terminal output for the exact URL.

Notes / gotchas
- MediaPipe runs from CDN at runtime. Internet access is required for pose detection with the default setup.
- Vite may switch to another port if 5173 is occupied — check the client terminal.
- The server currently provides only placeholder "demo guesses". Replace the demo logic in `server/index.js` with a real inference step to use a real classifier.
- The repository now contains `.gitignore` — do not commit `node_modules`.

WebSocket message contract (current)
- Client → Server
```json
{
  "type": "pose_frame",
  "sessionId": "uuid-or-null",
  "timestamp": 169xxxx,
  "keypoints": [x,y,score, x,y,score, ...]
}
```
- Server → Client
```json
{
  "type": "status" | "guess" | "session",
  "status": "waiting" | "pose_detected" | "...",
  "guess": "cat",
  "confidence": 0.82,
  "message": "optional text"
}
```

Files added/changed (high level)
- Added: `src/components/GamePanel.tsx`, `src/styles.css`, `src/global.d.ts`, `README.md`, `.gitignore`
- Removed: `src/components/GameUI.tsx`
- Modified: `src/hooks/usePoseDetector.ts` (dynamic CDN import)
- Created server scaffold: `server/index.js`

TODO (updated)
- [x] Scaffold React + Vite client
- [x] Add MediaPipe integration (CDN) and detector hook
- [x] Add Webcam, PoseOverlay, and GamePanel components
- [x] Create minimal Node mock backend (WebSocket + health)
- [x] Install server dependencies and verify health endpoint
- [ ] Add persistent dataset recording (IndexedDB or server upload)
- [ ] Add in‑browser training path (TF.js) and plug-in classifier
- [ ] Add server-side inference pipeline (TF/ONNX) as an alternative
- [ ] Add tests and CI
- [ ] Add LICENSE and CONTRIBUTING.md

If you'd like, I can:
- switch the MediaPipe approach to a local installed package (install `@mediapipe/pose`) to avoid runtime CDN import,
- implement a server endpoint to persist labeled frames (mock upload),
- or add a short script to automatically start both client and server in separate terminals.

I will keep this README up to date for any further changes to message contracts, major files, or commands.
