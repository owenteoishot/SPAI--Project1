/**
 * Minimal server for SPAI Charades
 *
 * Responsibilities:
 * - Serve static files from the client build (optional)
 * - Run a WebSocket server on port 3000 to receive pose frames
 * - Provide simple session management and echo/status messages for the frontend
 *
 * Run in development with: node server/index.js
 *
 * Note: keep this file intentionally simple so backend team can extend it later.
 */

const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const { v4: uuidv4 } = require("uuid");

const PORT = process.env.PORT || 3000;
const app = express();

// Optional: serve client build from ../dist if present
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

wss.on("connection", (ws, req) => {
  const sessionId = uuidv4();
  ws._sessionId = sessionId;
  if (!sessions.has(sessionId)) {
    sessions.set(sessionId, { lastSeen: Date.now(), clients: new Set() });
  }
  sessions.get(sessionId).clients.add(ws);

  console.log("WS connected", sessionId);

  // Send initial status
  ws.send(
    JSON.stringify({
      type: "session",
      sessionId,
      message: "connected",
    })
  );

  ws.on("message", (data) => {
    let msg = null;
    try {
      msg = JSON.parse(data);
    } catch (err) {
      console.warn("Invalid JSON received:", err);
      return;
    }

    if (msg.type === "pose_frame") {
      // Simple handling: update lastSeen and occasionally send a guess/status
      const s = sessions.get(msg.sessionId) || sessions.get(sessionId);
      if (s) s.lastSeen = Date.now();

      // For demo: every N frames randomly reply with a fake guess
      // (In production, forward frames to ML service or run classifier here)
      if (Math.random() < 0.02) {
        const guesses = ["cat", "jumping", "waving", "dancing", "tree"];
        const guess = guesses[Math.floor(Math.random() * guesses.length)];
        ws.send(
          JSON.stringify({
            type: "guess",
            guess,
            confidence: +(Math.random() * 0.6 + 0.4).toFixed(2),
            message: "demo guess",
          })
        );
      } else {
        // occasionally send a lightweight status ack
        if (Math.random() < 0.05) {
          ws.send(
            JSON.stringify({
              type: "status",
              status: "pose_received",
            })
          );
        }
      }
    } else if (msg.type === "ping") {
      ws.send(JSON.stringify({ type: "pong", timestamp: Date.now() }));
    } else {
      // Unknown message types: log for now
      console.log("WS message:", msg.type || "(no type)");
    }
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
