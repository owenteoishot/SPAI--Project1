import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import { ThemeProvider } from "./contexts/ThemeContext";

/**
 * Entry point for the SPAI Charades React app.
 * Uses React 18 createRoot API.
 * Wrapped with ThemeProvider to supply persistent light/dark theming.
 */

const container = document.getElementById("root")!;
const root = createRoot(container);
root.render(
  <ThemeProvider>
    <App />
  </ThemeProvider>
);
