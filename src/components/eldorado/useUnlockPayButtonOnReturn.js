"use client";

import { useEffect } from "react";

export function bindUnlockPayButtonOnReturn(setLoading, target) {
  const source = target || (typeof window !== "undefined" ? window : null);
  if (!source?.addEventListener) return () => {};
  function unlock() {
    setLoading(false);
  }
  source.addEventListener("pageshow", unlock);
  return () => source.removeEventListener("pageshow", unlock);
}

export function useUnlockPayButtonOnReturn(setLoading) {
  useEffect(() => bindUnlockPayButtonOnReturn(setLoading), [setLoading]);
}
