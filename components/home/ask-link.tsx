"use client";

import { useEffect, useState } from "react";
import { openChat, peekChat } from "@/components/eggs/registry";

/**
 * Words in the intro that open the chat widget. Pointing at them (or focusing them) wakes the agent:
 * a light sweeps through the words, a bubble with typing dots rises at their end, and the launcher in
 * the corner lifts and its face gets excited.
 */
export function AskLink({ children }: { children: React.ReactNode }) {
  const [on, setOn] = useState(false);
  const wake = (value: boolean) => {
    setOn(value);
    peekChat(value ? "excited" : null);
  };
  useEffect(() => () => peekChat(null), []);

  return (
    <button
      type="button"
      className="ask-link dotted cursor-pointer"
      data-on={on ? "" : undefined}
      onClick={() => {
        wake(false);
        openChat();
      }}
      onPointerEnter={(event) => event.pointerType === "mouse" && wake(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && wake(false)}
      onFocus={() => wake(true)}
      onBlur={() => wake(false)}
    >
      <span className="ask-words">{children}</span>
      <span className="ask-bubble" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}
