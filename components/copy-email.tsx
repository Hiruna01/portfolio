"use client";

import { Check, Copy, Mail } from "lucide-react";
import { useState } from "react";

export function CopyEmail({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {}
  }

  return (
    <span className="inline-flex items-center gap-1.5">
      <a href={`mailto:${email}`} className="inline-flex items-center gap-2 font-medium text-strong underline decoration-dot decoration-dotted underline-offset-4 transition-colors hover:text-accent hover:decoration-accent">
        <Mail className="size-4 text-soft" aria-hidden="true" strokeWidth={1.5} />
        {email}
      </a>
      <button
        type="button"
        onClick={copy}
        aria-label={copied ? "Email address copied" : "Copy email address"}
        className={`grid size-[22px] place-items-center transition-colors hover:text-strong ${copied ? "text-ok" : "text-soft"}`}
      >
        {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" strokeWidth={1.5} />}
      </button>
    </span>
  );
}
