"use client";

import { useState } from "react";

export default function PhysicalShareButton({ path, title }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const href = typeof window !== "undefined" ? new URL(path || window.location.pathname + window.location.search, window.location.origin).href : path;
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
    <button type="button" onClick={() => void share()} className="text-[13px] font-bold text-linkblue">
      {copied ? "لینک کپی شد" : "اشتراک‌گذاری"}
    </button>
  );
}
