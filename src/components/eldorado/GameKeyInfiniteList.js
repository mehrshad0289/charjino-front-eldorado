"use client";

import { useEffect, useRef, useState } from "react";
import GameKeyProductGrid from "./GameKeyProductGrid";

export default function GameKeyInfiniteList({ platform = "", q = "", page, totalPages }) {
  const last = Math.max(1, Number(totalPages) || 1);
  const start = Math.max(1, Number(page) || 1);
  const [extra, setExtra] = useState([]);
  const [nextPage, setNextPage] = useState(start + 1);
  const [pending, setPending] = useState(false);
  const sentinelRef = useRef(null);

  useEffect(() => {
    setExtra([]);
    setNextPage(start + 1);
  }, [platform, q, start, last]);

  useEffect(() => {
    if (nextPage > last || pending) return undefined;
    const node = sentinelRef.current;
    if (!node || typeof IntersectionObserver !== "function") return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        setPending(true);
        const params = new URLSearchParams();
        if (platform) params.set("platform", platform);
        if (q) params.set("q", q);
        params.set("page", String(nextPage));
        fetch(`/api/shop-games/keys?${params.toString()}`)
          .then((response) => response.json())
          .then((payload) => {
            const items = Array.isArray(payload?.data?.items) ? payload.data.items : [];
            if (items.length) setExtra((current) => [...current, ...items]);
            setNextPage((current) => current + 1);
          })
          .catch(() => {})
          .finally(() => setPending(false));
      },
      { rootMargin: "240px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [last, nextPage, pending, platform, q]);

  if (start >= last && extra.length === 0) return null;

  return (
    <div className="mt-3">
      {extra.length ? <GameKeyProductGrid items={extra} /> : null}
      {nextPage <= last ? <div ref={sentinelRef} className="h-8" aria-hidden="true" /> : null}
    </div>
  );
}
