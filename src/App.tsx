import React, { useEffect, useState } from "react";
import Webcam from "./components/Webcam";
import PoseOverlay from "./components/PoseOverlay";
import GamePanel from "./components/GamePanel";
import usePoseDetector from "./hooks/usePoseDetector";
import useWebSocket from "./hooks/useWebSocket";
import logo from "./assets/SPAILOGO.png";

/**
 * App - top level component for SPAI Charades frontend.
 *
 * Responsibilities:
 * - Initialize pose detector hook (MediaPipe)
 * - Initialize WebSocket connection to backend (ws://localhost:3000)
 * - Wire video element from Webcam to detector and overlay
 * - Send pose frames to backend via WebSocket
 *
 * Comments are included so backend/front-end teams can coordinate on the message schema.
 */

export default function App() {
  // videoRef is provided by the Webcam component and passed to the pose detector hook.
  const [videoElem, setVideoElem] = useState<HTMLVideoElement | null>(null);

  // pose: latest keypoints array (MediaPipe format). status: human-readable status.
  const { keypoints, status } = usePoseDetector(videoElem);

  // websocket hook manages connection and sending frames to ws://localhost:3000
  const { sendPoseFrame, connectionStatus } = useWebSocket("ws://localhost:3000");
  // UI theme: "dark" by default; toggle will add/remove the .light-theme class on the document root.
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  useEffect(() => {
    try {
      document.documentElement.classList.toggle("light-theme", theme === "light");
    } catch {}
  }, [theme]);

  // Send pose to server when available. Throttling and batching are handled inside the hook.
  useEffect(() => {
    if (!keypoints) return;
    // sendPoseFrame expects an object with timestamp and flattened keypoints
    sendPoseFrame({
      timestamp: Date.now(),
      keypoints, // normalized/flattened by poseSerializer inside detector hook
    });
  }, [keypoints, sendPoseFrame]);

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

          <div>
            {/* Theme toggle — toggles light/dark for better contrast */}
            <button
              className="btn theme-toggle"
              onClick={() => setTheme(theme === "light" ? "dark" : "light")}
              aria-pressed={theme === "light"}
              aria-label="Toggle theme"
              title="Toggle theme"
            ></button>
          </div>
        </div>
      </header>

      <main className="main-grid">
        <section className="video-area">
          {/* Webcam provides the HTMLVideoElement reference to the app */}
          <Webcam onVideoReady={setVideoElem} />
          {/* Overlay draws landmarks on top of the video element */}
          <PoseOverlay video={videoElem} keypoints={keypoints} />
        </section>

        <aside className="controls-area">
          <GamePanel />
        </aside>
      </main>

      <footer className="app-footer">
        <small>Minimal prototype — MediaPipe runs in-browser. WebSocket messages sent to ws://localhost:3000</small>
      </footer>
    </div>
  );
}
