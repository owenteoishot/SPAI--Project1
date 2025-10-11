# MODEL PLACEHOLDER — No runnable model included

This directory is a placeholder for future AI model code. It intentionally contains no executable model, no weights, and no network endpoints that perform inference. Its purpose is to document where to drop real model code later and provide a non-executable example "start" snippet for developers.

Why this exists
- The repository currently runs as a UI-first project with inference disabled.
- Keep model code separate from the frontend to avoid accidental execution or committing large artifacts.
- When you're ready to add a real model, place code here (recommended layout below) and update server integration points explicitly.

Recommended layout (informational)
- model/
  - README.md                      <-- you are reading it
  - START_MODEL_PLACEHOLDER.txt     <-- non-executable note (optional)
  - src/                            <-- put model source here (not present)
  - requirements.txt                <-- python deps for FastAPI model (not present)
  - start.sh (do NOT commit executable scripts with real keys/weights)

Non-executable example "start" snippet (for documentation only)
# This is documentation only — DO NOT run this file as-is
# Example: how a FastAPI model service might be started (informational)
# python -m venv .venv
# .venv\\Scripts\\activate
# pip install -r requirements.txt
# uvicorn model.src.main:app --host 0.0.0.0 --port 8000

Where to drop real model code later
- Add your model implementation under `model/src/` and a `requirements.txt` if using Python.
- Add a clear README documenting runtime, ports, and any authentication required.
- Secure any credentials and never commit model weights or secrets to the repo.

Notes about the current repository state (UI-only)
- Local inference and demo prediction code have been disabled/removed:
  - `src/hooks/usePoseDetector.ts` is stubbed (no MediaPipe loaded).
  - `src/adapters/poseAdapter.ts` contains inert adapters (no REST/WS inference).
  - `server/index.js` now only provides sessions and a health endpoint; it does NOT emit guesses/predictions.
- A previous mock server implementation (`server/mock_model_server.js`) may still exist; do not rely on it for inference.

Next steps when you add a real model
1. Implement the model service in `model/src/` (or separate repo).
2. Provide clear start instructions in `model/README.md`.
3. Update `src/adapters/poseAdapter.ts` or create a new adapter to communicate with your model (enable REST/WS).
4. Remove the inert adapter stubs and restore `usePoseDetector` if local inference will be used.
5. Ensure secure deployment (TLS, auth) before sending real biometric data.

This file is intentionally non-executable and safe to keep in the repository.