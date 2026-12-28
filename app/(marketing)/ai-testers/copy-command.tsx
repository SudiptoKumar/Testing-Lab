"use client";

import { useState } from "react";
import s from "./ai-testers.module.css";

export function CopyCommand({ code, label }: { code: string; label: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className={s.command}>
      <pre>
        <code>{code}</code>
      </pre>
      <button type="button" onClick={() => void copy()} aria-label={`Copy command: ${label}`}>
        {copied ? "Copied" : "Copy"}
      </button>
      <span className={s.srOnly} role="status">
        {copied ? "Command copied" : ""}
      </span>
    </div>
  );
}
