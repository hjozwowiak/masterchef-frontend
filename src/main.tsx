import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";
import { applyAccent, loadAccentId } from "./theme";

// Before the first render, so the page never shows without its accent color.
applyAccent(loadAccentId());

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
