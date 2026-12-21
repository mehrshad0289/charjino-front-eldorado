"use client";

import { useState } from "react";

function ShareIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="18" cy="5" r="2.4" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="6" cy="12" r="2.4" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="18" cy="19" r="2.4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.2 10.8 15.7 6.4M8.2 13.2 15.7 17.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export default function PhysicalShareButton({ path, title }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const href =
      typeof window !== "undefined"
        ? new URL(path || window.location.pathname + window.location.search, window.location.origin).href
        : path;
    try {
      if (navigator.share) {
        await navigator.share({ title: title || "", url: href });
        return;
      }
    } catch {
      // Fall through to copy when share is cancelled or unavailable.
    }
    try {
      await navigator.clipboard.writeText(href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void share()}
      aria-label={copied ? "لینک کپی شد" : "اشتراک‌گذاری"}
      className="mt-1 text-ink"
    >
      <ShareIcon />
    </button>
  );
}
