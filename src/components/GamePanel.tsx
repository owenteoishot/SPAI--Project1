import React, { useEffect } from "react";
// @ts-ignore - static asset import declared in src/global.d.ts
import logo from "../assets/SPAILOGO.png";
import { useGame } from "../contexts/GameContext";

export default function GamePanel() {
  const {
    running,
    roundDuration,
    timeLeft,
    currentPrompt,
    score,
    startRound,
    stopRound,
    setPrompt,
    addScore,
    resetScore,
    setRoundDuration,
  } = useGame();

  useEffect(() => {
    const onServer = (ev: Event) => {
      const msg = (ev as CustomEvent).detail;
      if (!msg) return;
      if (msg.type === "prediction" || msg.type === "guess") {
        const text = `${msg.label || msg.guess} (${Math.round((msg.confidence || 0) * 100)}%)`;
        setPrompt(text);
      } else if (msg.type === "status") {
        setPrompt(msg.status || msg.message || "Status update");
      } else if (msg.type === "session") {
        setPrompt("Connected — session ready");
      }
    };
    window.addEventListener("spai:prediction", onServer as EventListener);
    window.addEventListener("spai:server", onServer as EventListener);
    return () => {
      window.removeEventListener("spai:prediction", onServer as EventListener);
      window.removeEventListener("spai:server", onServer as EventListener);
    };
  }, [setPrompt]);

  return (
    <div>
      <header style={{ display: "flex", alignItems: "center", gap: 8, padding: 12 }}>
        {/* @ts-ignore */}
        <img src={logo} alt="SPAI logo" style={{ height: 40, width: "auto", display: "block" }} />
        <div style={{ color: "#ff0000", fontWeight: 700, fontSize: 18 }}>SPAI CHARADES</div>
      </header>

      <main className="game-panel" aria-live="polite">
        <section className="status-large" role="status" aria-live="polite">
          <div className="status-text">{currentPrompt ?? "Waiting for prompt..."}</div>
        </section>

        <section className="big-timer center" aria-live="polite" aria-atomic="true" style={{ marginTop: 12 }}>
          <div className="timer-number">{timeLeft}s</div>
          <div className="timer-label">Time left</div>
        </section>

        <div className="panel-controls" style={{ display: "flex", gap: 12, marginTop: 12 }}>
          <button className="btn btn-primary" onClick={() => startRound()} disabled={running} aria-pressed={running}>
            Start
          </button>

          <button className="btn btn-primary" onClick={() => stopRound()} disabled={!running}>
            Stop
          </button>

          <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
            <label className="small" style={{ color: "var(--muted)" }}>Round</label>
            <input
              type="number"
              min={5}
              max={180}
              value={roundDuration}
              onChange={(e) => setRoundDuration(Number(e.target.value))}
              style={{
                width: 84,
                padding: 8,
                borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.06)",
                background: "transparent",
                color: "var(--text)",
              }}
              aria-label="Round duration seconds"
            />
          </div>
        </div>

        <aside className="guess-area" style={{ marginTop: 18 }}>
          <div style={{ fontSize: 13, color: "var(--muted)" }}>Score</div>
          <div style={{ fontSize: 20, fontWeight: 800, marginTop: 6 }}>{score}</div>

          <div style={{ marginTop: 12 }}>
            <div style={{ fontSize: 13, color: "var(--muted)" }}>Controls</div>
            <div style={{ marginTop: 8, display: "flex", gap: 8 }}>
              <button className="btn" onClick={() => addScore(1)}>+1</button>
              <button className="btn" onClick={() => addScore(-1)}>-1</button>
              <button className="btn" onClick={resetScore}>Reset</button>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
