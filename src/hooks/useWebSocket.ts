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
 * - Expose `connectionStatus` and `lastServerMessage` for UI
 *
 * Message contract (example):
 *  Client -> Server: { type: "pose_frame", sessionId, timestamp, keypoints: [...] }
 *  Server -> Client: { type: "status" | "guess", status, guess?, confidence?, message? }
 *
 * This hook intentionally keeps messages JSON-serializable and small (flattened keypoints).
 */

type PoseFrame = {
  timestamp: number;
  keypoints: number[]; // flattened [x,y,score,...]
  sessionId?: string;
};

type ServerMsg = {
  type?: string;
  [k: string]: any;
};

export default function useWebSocket(url: string) {
  const [connectionStatus, setConnectionStatus] = useState<string>("disconnected");
  const [lastServerMessage, setLastServerMessage] = useState<ServerMsg | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const latestPayload = useRef<PoseFrame | null>(null);
  const sendInterval = useRef<number | null>(null);
  const reconnectTimer = useRef<number | null>(null);

  // Establish WebSocket connection
  useEffect(() => {
    let mounted = true;

    const connect = () => {
      setConnectionStatus("connecting");
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!mounted) return;
        setConnectionStatus("connected");
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data);
          setLastServerMessage(msg);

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
        // attempt reconnect with backoff
        const t = window.setTimeout(() => connect(), 1000);
        reconnectTimer.current = t;
      };

      ws.onerror = (err) => {
        console.warn("useWebSocket: socket error", err);
        // errors will trigger close which schedules reconnect
      };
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
  }, [url]);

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
          sessionId: payload.sessionId || null,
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
  }, []);

  // API: enqueue the latest pose frame (overwrites previous until next send tick)
  const sendPoseFrame = useCallback((frame: PoseFrame) => {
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
  };
}
