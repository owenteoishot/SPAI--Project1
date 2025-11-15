import React, { useEffect, useRef, useState } from "react";
import Webcam from "./components/Webcam";
import PoseOverlay from "./components/PoseOverlay";
import GamePanel from "./components/GamePanel";
import usePoseDetector from "./hooks/usePoseDetector";
import useWebSocket from "./hooks/useWebSocket";
//comment out below if want remove
 // @ts-ignore - static asset import (PNG) is declared in src/global.d.ts
import logo from "./assets/SPAILOGO.png";
import { useTheme } from "./contexts/ThemeContext";
import {
  PoseAdapter,
  LocalPoseAdapter,
  ServerPoseAdapter,
  PoseFrame,
} from "./adapters/poseAdapter";

/**
 * App - top level component for SPAI Charades frontend.
 *
 * Enhancements:
 * - Uses ThemeContext for persistent theme preference
 * - Adds a compact HUD (top-right) with camera preview toggle, current prompt (placeholder),
 *   score, timer summary, and theme toggle
 * - Uses a pluggable PoseAdapter interface to forward frames to local or server adapters
 *
 * Adapter selection:
 * - Default adapter: read from import.meta.env.VITE_POSE_ADAPTER ("local" or "server")
 * - For server adapter, configure VITE_MODEL_REST_URL and/or VITE_MODEL_WS_URL in .env
 *
 * Notes:
 * - Per project decision, rounds are configurable and auto-scoring is disabled by default (Preset C).
 * - MediaPipe integration remains in use via usePoseDetector and can be removed later by deleting LocalPoseAdapter.
 */

export default function App() {
  const [videoElem, setVideoElem] = useState<HTMLVideoElement | null>(null);
  const { keypoints, status } = usePoseDetector(videoElem);
  const wsUrl = (import.meta as any).env?.VITE_SERVER_WS_URL || "ws://localhost:3000";
  const { sendPoseFrame, connectionStatus, sessionId, setSessionId } = useWebSocket(wsUrl);

  const { theme, toggleTheme } = useTheme();

  // HUD state
  const [showCameraPreview, setShowCameraPreview] = useState(true);
  const [currentPrompt, setCurrentPrompt] = useState<string>("(waiting for prompt)");
  const [score, setScore] = useState<number>(0);
  const [timeLeft, setTimeLeft] = useState<number>(0);

  // Adapter setup (single instance)
  const adapterRef = useRef<PoseAdapter | null>(null);
  useEffect(() => {
    const adapterName = ((import.meta as any).env?.VITE_POSE_ADAPTER as string) || "local";
    if (adapterRef.current) {
      try {
        adapterRef.current.stop?.();
      } catch {}
      adapterRef.current = null;
    }

    if (adapterName === "server") {
      const restUrl = ((import.meta as any).env?.VITE_MODEL_REST_URL as string) || "http://localhost:8000/predict";
      const wsModelUrl = ((import.meta as any).env?.VITE_MODEL_WS_URL as string) || "ws://localhost:8000/ws";
      adapterRef.current = new ServerPoseAdapter({ restUrl, wsUrl: wsModelUrl });
    } else {
      adapterRef.current = new LocalPoseAdapter({ enableHeuristic: false });
    }

    try {
      adapterRef.current.start?.();
      // subscribe to predictions emitted by adapter
      const unsubscribe = adapterRef.current.onPrediction((p) => {
        // re-dispatch as window event for GamePanel / other UI
        try {
          window.dispatchEvent(new CustomEvent("spai:prediction", { detail: p }));
        } catch {}
      });
      return () => {
        unsubscribe();
        adapterRef.current?.stop?.();
      };
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // run once on mount

  // Persist server sessionId if available from ws hook
  useEffect(() => {
    if (sessionId) {
      // adapter can use sessionId when sending frames (server adapter uses frame.sessionId)
      // also expose to other parts of the app if needed
      setSessionId(sessionId);
    }
  }, [sessionId, setSessionId]);

  // When keypoints change, forward to adapter and to websocket transport
  useEffect(() => {
    if (!keypoints) return;
    const frame: PoseFrame = {
      timestamp: Date.now(),
      keypoints,
      sessionId: sessionId || null,
    };

    // forward to adapter for server/local prediction handling
    try {
      adapterRef.current?.handlePoseFrame(frame);
    } catch {}

    // also send to central server/ws transport (throttled within hook)
    sendPoseFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keypoints, sendPoseFrame, sessionId]);

  // Example prediction listener: update HUD prompt when prediction received (non-scoring mode)
  useEffect(() => {
    const onPred = (ev: Event) => {
      const msg = (ev as CustomEvent).detail;
      if (!msg) return;
      if (msg.type === "prediction") {
        // update small HUD: show latest label and confidence
        setCurrentPrompt(`${msg.label} (${Math.round((msg.confidence || 0) * 100)}%)`);
        // no auto-scoring per preset C — score updates should be manual/experiment-driven
      }
    };
    window.addEventListener("spai:prediction", onPred as EventListener);
    window.addEventListener("spai:server", onPred as EventListener); // server may also send predictions on spai:server
    return () => {
      window.removeEventListener("spai:prediction", onPred as EventListener);
      window.removeEventListener("spai:server", onPred as EventListener);
    };
  }, []);

  // HUD compact component
  const Hud = () => (
    <div style={{ position: "absolute", top: 12, right: 12, display: "flex", gap: 12, alignItems: "center", zIndex: 60 }}>
      {showCameraPreview && videoElem && (
        <div style={{ width: 120, height: 80, overflow: "hidden", borderRadius: 8, border: "1px solid rgba(255,255,255,0.06)" }}>
          <video style={{ width: "100%", height: "100%", objectFit: "cover" }} muted playsInline ref={(v) => {
            if (v && videoElem && v.srcObject !== videoElem.srcObject) {
              try {
                v.srcObject = videoElem.srcObject;
                v.play().catch(()=>{});
              } catch {}
            }
          }} />
        </div>
      )}

      <div style={{ background: "var(--glass)", padding: 8, borderRadius: 8, minWidth: 180 }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>Prompt</div>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>Score: <strong>{score}</strong></div>
        </div>
        <div style={{ fontWeight: 800, marginTop: 6 }}>{currentPrompt}</div>
        <div style={{ marginTop: 6, display: "flex", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ fontSize: 12, color: "var(--muted)" }}>Timer: {timeLeft}s</div>
          <div style={{ display: "flex", gap: 6 }}>
            <button className="btn" onClick={() => setShowCameraPreview((s) => !s)} aria-pressed={showCameraPreview} title="Toggle camera preview">
              {showCameraPreview ? "Hide Cam" : "Show Cam"}
            </button>
            <button className="btn theme-toggle" onClick={toggleTheme} aria-pressed={theme === "light"} title="Toggle theme" />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="app-root">
      <header className="app-header">
        <div className="logo">
          <img src={logo} alt="SPAI logo" className="logo-img" />
          <h1>SPAI Charades</h1>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div className="status" style={{ textAlign: "right" }}>
            <div>Server: {connectionStatus}</div>
            <div>Detector: {status}</div>
          </div>
        </div>
      </header>

      <main className="main-grid">
        <section className="video-area" style={{ position: "relative" }}>
          <Webcam onVideoReady={setVideoElem} />
          <PoseOverlay video={videoElem} keypoints={keypoints} />
          <Hud />
        </section>

        <aside className="controls-area">
          <GamePanel />
        </aside>
      </main>

      <footer className="app-footer">
        <small>Workshop mode — frames/keypoints are sent to configured model endpoints; auto-scoring disabled.</small>
      </footer>
    </div>
  );
}
