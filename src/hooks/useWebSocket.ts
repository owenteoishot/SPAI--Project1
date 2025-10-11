import { useCallback, useEffect, useRef, useState } from "react";

/**
 * useWebSocket
 *
 * Simple WebSocket hook for sending pose frames to a backend and receiving messages.
 *
 * Responsibilities:
 * - Maintain a WebSocket connection to the provided URL
 * - Provide `sendPoseFrame(payload)` to enqueue the latest pose payload
 * - Throttle outgoing messages to ~10 FPS to avoid saturating the socket
 * - Expose `connectionStatus`, `sessionId` and `lastServerMessage` for UI
 *
 * Message contract (example):
 *  Client -> Server: { type: "pose_frame", sessionId, timestamp, keypoints: [...] }
 *  Server -> Client: { type: "status" | "guess" | "session" | "prediction", ... }
 *
 * This hook intentionally keeps messages JSON-serializable and small (flattened keypoints).
 */

type PoseFrame = {
  timestamp: number;
  keypoints: number[]; // flattened [x,y,score,...]
  sessionId?: string | null;
};

type ServerMsg = {
  type?: string;
  [k: string]: any;
};

const STORAGE_SESSION_KEY = "spai_session";

export default function useWebSocket(url: string) {
  const [connectionStatus, setConnectionStatus] = useState<string>("disconnected");
  const [lastServerMessage, setLastServerMessage] = useState<ServerMsg | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_SESSION_KEY);
    } catch {
      return null;
    }
  });

  const wsRef = useRef<WebSocket | null>(null);
  const latestPayload = useRef<PoseFrame | null>(null);
  const sendInterval = useRef<number | null>(null);
  const reconnectTimer = useRef<number | null>(null);

  // Helper to persist sessionId
  const persistSessionId = (id: string | null) => {
    try {
      if (id) localStorage.setItem(STORAGE_SESSION_KEY, id);
      else localStorage.removeItem(STORAGE_SESSION_KEY);
    } catch {}
    setSessionId(id);
  };

  // Establish WebSocket connection
  useEffect(() => {
    let mounted = true;
    let backoff = 500;

    const connect = () => {
      setConnectionStatus("connecting");
      try {
        const ws = new WebSocket(url);
        wsRef.current = ws;

        ws.onopen = () => {
          if (!mounted) return;
          setConnectionStatus("connected");

          // If we have a persisted sessionId, inform the server (best-effort)
          if (sessionId) {
            try {
              ws.send(JSON.stringify({ type: "resume", sessionId }));
            } catch {}
          }
        };

        ws.onmessage = (ev) => {
          try {
            const msg = JSON.parse(ev.data);
            setLastServerMessage(msg);

            // If server provides a canonical session id, persist it
            if (msg && msg.type === "session" && msg.sessionId) {
              persistSessionId(String(msg.sessionId));
            }

            // Re-dispatch server messages as a window event so UI components (GamePanel)
            // can listen without coupling to this hook implementation.
            // Example listener:
            // window.addEventListener('spai:server', (e) => { console.log(e.detail) })
            try {
              window.dispatchEvent(new CustomEvent("spai:server", { detail: msg }));
            } catch (dispatchErr) {
              // ignore - non-browser environments may not support window CustomEvent
            }
          } catch (err) {
            console.warn("useWebSocket: invalid JSON from server", err);
          }
        };

        ws.onclose = () => {
          if (!mounted) return;
          setConnectionStatus("disconnected");
          // attempt reconnect with exponential backoff and jitter
          const jitter = Math.random() * 300;
          const delay = Math.min(10000, backoff + jitter);
          backoff = Math.min(5000, backoff * 1.5);
          reconnectTimer.current = window.setTimeout(() => connect(), delay);
        };

        ws.onerror = (err) => {
          console.warn("useWebSocket: socket error", err);
          // errors will trigger close which schedules reconnect
        };
      } catch (err) {
        // connection creation failed
        console.warn("useWebSocket: failed to create WebSocket", err);
        // schedule retry
        reconnectTimer.current = window.setTimeout(() => connect(), 1000 + Math.random() * 500);
      }
    };

    connect();

    return () => {
      mounted = false;
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current);
        reconnectTimer.current = null;
      }
      if (wsRef.current) {
        try {
          wsRef.current.close();
        } catch {}
        wsRef.current = null;
      }
    };
    // intentionally include sessionId so on reconnect we can send resume
  }, [url, sessionId]);

  // Throttled sender: every 100ms (10 FPS) send latest payload if present
  useEffect(() => {
    // start interval
    sendInterval.current = window.setInterval(() => {
      const ws = wsRef.current;
      const payload = latestPayload.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      if (!payload) return;
      try {
        const message = {
          type: "pose_frame",
          timestamp: payload.timestamp,
          sessionId: payload.sessionId ?? sessionId ?? null,
          keypoints: payload.keypoints,
        };
        ws.send(JSON.stringify(message));
      } catch (err) {
        console.warn("useWebSocket: send error", err);
      }
      // Clear payload after sending to avoid repeated sends of same frame
      latestPayload.current = null;
    }, 100);

    return () => {
      if (sendInterval.current) {
        clearInterval(sendInterval.current);
        sendInterval.current = null;
      }
    };
    // sessionId is referenced above for inclusion in messages
  }, [sessionId]);

  // API: enqueue the latest pose frame (overwrites previous until next send tick)
  const sendPoseFrame = useCallback((frame: PoseFrame) => {
    // if caller didn't include sessionId, leave it null so sender picks up persisted session
    latestPayload.current = frame;
  }, []);

  // Optional: manual send immediate (not throttled)
  const sendImmediate = useCallback((obj: any) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return false;
    try {
      ws.send(JSON.stringify(obj));
      return true;
    } catch {
      return false;
    }
  }, []);

  return {
    connectionStatus,
    lastServerMessage,
    sendPoseFrame,
    sendImmediate,
    sessionId,
    setSessionId: persistSessionId,
  };
}
