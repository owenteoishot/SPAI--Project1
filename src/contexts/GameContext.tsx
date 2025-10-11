import React, { createContext, useContext, useEffect, useState, ReactNode } from "react";

/**
 * GameContext
 *
 * Provides global game state for rounds, timer, prompt and score.
 * - Rounds are configurable (duration in seconds)
 * - No auto-scoring (Preset C). Scoring updates via addScore()
 * - Exposes startRound / stopRound and event dispatch for compatibility
 *
 * Usage:
 * - Wrap app with <GameProvider> (or rely on GamePanel which will be inside the provider)
 * - useGame() to read/write game state from any component
 */

type GameState = {
  running: boolean;
  roundDuration: number;
  timeLeft: number;
  currentPrompt: string | null;
  score: number;
};

type GameActions = {
  startRound: (duration?: number) => void;
  stopRound: () => void;
  setPrompt: (p: string | null) => void;
  addScore: (delta?: number) => void;
  resetScore: () => void;
  setRoundDuration: (s: number) => void;
};

const DEFAULT_DURATION = 30;

const GameContext = createContext<(GameState & GameActions) | undefined>(undefined);

export function GameProvider({ children }: { children: ReactNode }) {
  const [running, setRunning] = useState<boolean>(false);
  const [roundDuration, setRoundDurationState] = useState<number>(DEFAULT_DURATION);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [currentPrompt, setCurrentPromptState] = useState<string | null>(null);
  const [score, setScoreState] = useState<number>(0);

  useEffect(() => {
    let timer: number | null = null;
    if (running && timeLeft > 0) {
      timer = window.setInterval(() => {
        setTimeLeft((t) => {
          if (t <= 1) {
            // round ends
            setRunning(false);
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

  const startRound = (duration?: number) => {
    const d = duration ?? roundDuration;
    setTimeLeft(d);
    setRunning(true);
    window.dispatchEvent(new CustomEvent("spai:round_start", { detail: { duration: d } }));
  };

  const stopRound = () => {
    setRunning(false);
    window.dispatchEvent(new CustomEvent("spai:round_stop"));
  };

  const setPrompt = (p: string | null) => {
    setCurrentPromptState(p);
  };

  const addScore = (delta = 1) => {
    setScoreState((s) => s + delta);
  };

  const resetScore = () => {
    setScoreState(0);
  };

  const setRoundDuration = (s: number) => {
    setRoundDurationState(s);
  };

  return (
    <GameContext.Provider
      value={{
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
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within GameProvider");
  return ctx;
}