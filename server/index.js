/**
 * Minimal placeholder server for SPAI Charades (inference disabled)
 *
 * Responsibilities:
 * - Serve static files from the client build (optional)
 * - Run a WebSocket server on port 3000 to establish sessions and accept pose frames
 * - Provide a health endpoint
 *
 * Important: this server intentionally does NOT perform inference, guessing, or auto-scoring.
 * It only announces a session id on connect and records last-seen timestamps. This keeps
 * the project runnable while removing any working "AI charades" functionality.
 */

const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const { v4: uuidv4 } = require("uuid");

const PORT = process.env.PORT || 3000;
const app = express();

// Optional: serve client build from ../public if present
app.use(express.static("public"));
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", time: Date.now() });
});

const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

/**
 * Simple in-memory session store
 * sessionId -> { lastSeen, clients: Set(ws) }
 */
const sessions = new Map();

wss.on("connection", (ws) => {
  const sessionId = uuidv4();
  ws._sessionId = sessionId;
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, { lastSeen: Date.now(), clients: new Set() });
  }
  sessions.get(sessionId).clients.add(ws);

  console.log("WS connected", sessionId);

  // Send initial session event only
  try {
    ws.send(
      JSON.stringify({
        type: "session",
        sessionId,
        message: "connected",
      })
    );
  } catch (err) {
    // ignore send errors
  }

  ws.on("message", (data) => {
    let msg = null;
    try {
      msg = JSON.parse(data);
    } catch (err) {
      console.warn("Invalid JSON received:", err);
      return;
    }

    // Update lastSeen for the associated session if provided.
    if (msg && msg.type === "pose_frame") {
      const s = sessions.get(msg.sessionId) || sessions.get(sessionId);
      if (s) s.lastSeen = Date.now();
      // Intentionally do NOT emit guesses, predictions, or status messages.
      // This server accepts pose frames for telemetry only.
      return;
    }

    if (msg && msg.type === "ping") {
      try {
        ws.send(JSON.stringify({ type: "pong", timestamp: Date.now() }));
      } catch {}
      return;
    }

    // Unknown or unsupported types are ignored (no inference performed).
  });

  ws.on("close", () => {
    console.log("WS closed", sessionId);
    const s = sessions.get(sessionId);
    if (s) {
      s.clients.delete(ws);
      if (s.clients.size === 0) sessions.delete(sessionId);
    }
  });

  ws.on("error", (err) => {
    console.warn("WS error", err);
  });
});

server.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
  console.log(`WebSocket server running on ws://localhost:${PORT}`);
});
