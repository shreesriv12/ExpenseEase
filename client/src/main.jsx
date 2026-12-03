import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import "./styles.css";
import { registerSW } from "virtual:pwa-register";

const updateServiceWorker = registerSW({
  immediate: true,
  onNeedRefresh() {
    if (window.confirm("A new ExpenseEase version is available. Update now?"))
      updateServiceWorker(true);
  },
  onOfflineReady() {
    console.info("ExpenseEase is ready for offline use.");
  },
});

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
