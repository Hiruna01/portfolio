"use client";

import { found, prefersReducedMotion } from "@/components/eggs/registry";

/** "Soon" on a post still being written. Knock on it and hard hats rain down. */
export function Soon() {
  function knock() {
    found("soon");
    if (prefersReducedMotion()) return;
    for (let i = 0; i < 36; i++) {
      const hat = document.createElement("span");
      hat.className = "hat";
      hat.textContent = "⛑️";
      hat.setAttribute("aria-hidden", "true");
      hat.style.left = `${Math.random() * 100}vw`;
      hat.style.fontSize = `${18 + Math.random() * 14}px`;
      hat.style.animationDelay = `${(Math.random() * 0.5).toFixed(2)}s`;
      hat.style.setProperty("--d", `${(1.4 + Math.random() * 1.4).toFixed(2)}s`);
      hat.style.setProperty("--dx", `${Math.round(Math.random() * 80 - 40)}px`);
      hat.style.setProperty("--r", `${Math.round(Math.random() * 720 - 360)}deg`);
      document.body.appendChild(hat);
      window.setTimeout(() => hat.remove(), 3500);
    }
  }
  return (
    <button type="button" className="soon" title="Still being written" onClick={knock}>
      Soon
    </button>
  );
}
