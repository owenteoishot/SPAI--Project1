import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

/**
 * Entry point for the SPAI Charades React app.
 * Uses React 18 createRoot API.
 */

const container = document.getElementById("root")!;
const root = createRoot(container);
root.render(<App />);
