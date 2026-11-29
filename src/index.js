import React from "react";
import ReactDOM from "react-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import App from "./App.jsx";
import * as serviceWorkerRegistration from "./serviceWorkerRegistration";

// Suppress benign browser ResizeObserver loop notification from triggering CRA error overlay
window.addEventListener("error", (e) => {
  if (
    e.message &&
    (e.message.includes("ResizeObserver loop completed with undelivered notifications") ||
      e.message.includes("ResizeObserver loop limit exceeded"))
  ) {
    e.stopImmediatePropagation();
    e.preventDefault();
  }
});

ReactDOM.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
  document.getElementById("root")
);

// Register Progressive Web App Service Worker
serviceWorkerRegistration.register();