"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

export function CopyButton({ value, label = "Copier" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex size-8 items-center justify-center rounded-full text-ink-500 hover:bg-lin-100 hover:text-ink-900"
    >
      {copied ? <Check className="size-4 text-atlantic-500" aria-hidden /> : <Copy className="size-4" aria-hidden />}
    </button>
  );
}
