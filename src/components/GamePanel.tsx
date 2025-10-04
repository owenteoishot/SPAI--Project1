import React, { useEffect, useState } from "react";
import logo from "../assets/SPAILOGO.png";

/**
 * GamePanel
 *
 * Replaces the previous GameUI with a gamified, independent control panel.
 * - Bigger timer and status banner
 * - Start / Stop / Pause controls
 * - Displays last guess + confidence and a small recent-guess history
 * - Recording controls are intentionally hidden (dataset collection done by teammate)
 *
 * Integration notes:
 * - Listens for `spai:server` events dispatched by the WebSocket hook (or App).
 * - Emits round lifecycle events via window events so other layers can react:
 *     spai:round_start { detail: { duration } }
 *     spai:round_stop
 *
 * Accessibility:
 * - Uses aria-live regions for status and timer updates.
 */

export default function GamePanel() {
  const [running, setRunning] = useState(false);
  const [roundSeconds, setRoundSeconds] = useState<number>(30);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [status, setStatus] = useState<string>("Waiting for server...");
  const [lastGuess, setLastGuess] = useState<string | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  // Timer loop
  useEffect(() => {
    let timer: number | null = null;
    if (running && timeLeft > 0) {
      timer = window.setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) {
            // round ends
            setRunning(false);
            setStatus("Round complete");
            window.dispatchEvent(new CustomEvent("spai:round_end"));
            return 0;
          }
          return t - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [running, timeLeft]);

  // Listen for server messages re-dispatched as window events
  useEffect(() => {
    const onServer = (ev: Event) => {
      const msg = (ev as CustomEvent).detail;
      if (!msg) return;
      if (msg.type === "guess") {
        const text = `${msg.guess} (${Math.round((msg.confidence || 0) * 100)}%)`;
        setLastGuess(text);
        setStatus("AI made a guess");
        setHistory((h) => [text, ...h].slice(0, 6));
      } else if (msg.type === "status") {
        setStatus(msg.status || msg.message || "Status update");
      } else if (msg.type === "session") {
        setStatus("Connected — session ready");
      }
    };
    window.addEventListener("spai:server", onServer as EventListener);
    return () => window.removeEventListener("spai:server", onServer as EventListener);
  }, []);

  const startRound = () => {
    setTimeLeft(roundSeconds);
    setRunning(true);
    setStatus("Round started");
    window.dispatchEvent(new CustomEvent("spai:round_start", { detail: { duration: roundSeconds } }));
  };

  const stopRound = () => {
    setRunning(false);
    setStatus("Round stopped");
    window.dispatchEvent(new CustomEvent("spai:round_stop"));
  };

  return (
    <div className="game-panel">
      <div className="status-large" role="status" aria-live="polite">
        <div className="status-brand"><img src={logo} alt="SPAI" className="status-brand-img" /></div>
        <div className="status-text">{status}</div>
      </div>

      <div className="big-timer center" aria-live="polite" aria-atomic>
        <div className="timer-number">{timeLeft}s</div>
        <div className="timer-label">Time left</div>
      </div>

      <div className="panel-controls" style={{ display: "flex", gap: 12, marginTop: 12 }}>
        <button className="btn btn-primary" onClick={startRound} disabled={running}>
          Start
        </button>
        <button className="btn btn-primary" onClick={stopRound} disabled={!running}>
          Stop
        </button>

        <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
          <label className="small" style={{ color: "var(--muted)" }}>Round</label>
          <input
            type="number"
            min={5}
            max={180}
            value={roundSeconds}
            onChange={(e) => setRoundSeconds(Number(e.target.value))}
            style={{ width: 84, padding: 8, borderRadius: 8, border: "1px solid rgba(255,255,255,0.06)", background: "transparent", color: "var(--text)" }}
          />
        </div>
      </div>

      <div className="guess-area" style={{ marginTop: 18 }}>
        <div style={{ fontSize: 13, color: "var(--muted)" }}>Current guess</div>
        <div style={{ fontSize: 20, fontWeight: 800, marginTop: 6 }}>
          {lastGuess ?? "—"}
        </div>

        <div style={{ marginTop: 12 }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>Recent guesses</div>
          <ul style={{ marginTop: 8, paddingLeft: 16 }}>
            {history.length === 0 && <li className="small">No guesses yet</li>}
            {history.map((g, i) => (
              <li key={i} className="small">{g}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
