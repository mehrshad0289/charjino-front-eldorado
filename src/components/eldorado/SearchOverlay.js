"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FA } from "./data/faCopy";
import {
  ALL_MEGA_VERTICALS,
  collectGlobalMegaHits,
  mapSmartSearchItems,
  rankMegaHits,
  uniqueMegaGames,
} from "../../lib/mega-gift-search";
import { loadNavMega, peekNavMega } from "./nav-mega-client";
import ShopNoResults from "./ShopNoResults";
import { SearchPending } from "./GiftMegaSearch";
import { hotjarSuppress } from "@/lib/hotjar";

function SearchGlyph({ stroke }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="7" stroke={stroke} strokeWidth="2" />
      <path d="m20 20-3.5-3.5" stroke={stroke} strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function OverlayLabel() {
  return (
    <div className="pb-4 text-xs font-bold uppercase leading-[16.8px] text-navgray">
      {FA.popularCategories}
    </div>
  );
}

function ResultRows({ items, desktop, onSelect }) {
  return items.map((it) => (
    <div key={it.href + it.name}>
      <Link href={it.href || "/"} prefetch aria-label={it.name} onClick={onSelect} className="text-sm leading-[21px]">
        {desktop ? (
          <div className="flex h-[42px] items-center gap-2 truncate rounded-lg text-base leading-6 text-white">
            {it.icon ? (
              <span className="h-7 max-w-fit shrink-0 overflow-hidden rounded-sm">
                <img src={it.icon} alt="" width="28" height="28" className="block h-7 w-7 object-cover align-middle" />
              </span>
            ) : null}
            <span className="block min-w-0 flex-1 overflow-hidden text-ellipsis" dir="auto">
              {it.name}
            </span>
            {it.category ? <span className="shrink-0 text-xs text-navgray">{it.category}</span> : null}
          </div>
        ) : (
          <span className="flex items-center gap-4 py-[11px]">
            {it.icon ? (
              <span className="h-8 w-8 shrink-0 overflow-hidden rounded-lg">
                <img src={it.icon} alt="" width="32" height="32" className="block h-8 w-8 object-cover align-middle" />
              </span>
            ) : null}
            <span className="min-w-0 flex-1 truncate text-base text-ink hover:underline" dir="auto">
              {it.name}
            </span>
            {it.category ? <span className="shrink-0 text-sm text-graytext">{it.category}</span> : null}
          </span>
        )}
      </Link>
    </div>
  ));
}

const SEARCH_LABELS = {
  giftCards: FA.giftCards,
  topUps: FA.topUps,
  currency: FA.currency,
  accounts: FA.accounts,
  items: FA.items,
  boosting: FA.boosting,
  games: FA.games,
  physicalProducts: FA.physicalProducts,
};

const MEGA_LABELS = {
  "Gift cards": FA.giftCards,
  "Top ups": FA.topUps,
  Accounts: FA.accounts,
  Items: FA.items,
  Currency: FA.currency,
  Games: FA.games,
  Boosting: FA.boosting,
};

function toOverlayRows(rows) {
  return rows.map((row) => ({
    name: row.name,
    icon: row.img,
    href: row.href,
    category: row.category,
  }));
}

export default function SearchOverlay({ onClose }) {
  const [query, setQuery] = useState("");
  const [idleItems, setIdleItems] = useState([]);
  const [hubTick, setHubTick] = useState(0);
  const [apiHits, setApiHits] = useState([]);
  const [apiFor, setApiFor] = useState("");
  const [apiPending, setApiPending] = useState(false);
  const [physicalHits, setPhysicalHits] = useState([]);
  const [physicalFor, setPhysicalFor] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch("/api/catalog-categories")
      .then((res) => res.json())
      .then((payload) => {
        if (!cancelled && payload?.success && Array.isArray(payload.data)) {
          setIdleItems(payload.data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    Promise.all(ALL_MEGA_VERTICALS.map((key) => loadNavMega(key))).then(() => {
      if (!cancelled) setHubTick((value) => value + 1);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const q = query.trim();
  const searching = q.length >= 1;
  const hubsReady = hubTick > 0;
  const localHits = useMemo(() => {
    if (!searching) return [];
    return collectGlobalMegaHits(q, peekNavMega, MEGA_LABELS);
  }, [q, searching, hubTick]);

  useEffect(() => {
    if (!searching) {
      setApiHits([]);
      setApiFor("");
      setApiPending(false);
      setPhysicalHits([]);
      setPhysicalFor("");
      return undefined;
    }
    let cancelled = false;
    setApiPending(true);
    const timer = setTimeout(() => {
      Promise.all([
        fetch(`/api/search?q=${encodeURIComponent(q)}&mode=products&per_page=30`).then((res) => res.json()),
        fetch(`/api/physical-search?q=${encodeURIComponent(q)}&per_page=12`)
          .then((res) => res.json())
          .catch(() => ({ data: { items: [] } })),
      ])
        .then(([payload, physicalPayload]) => {
          if (cancelled) return;
          setApiHits(mapSmartSearchItems(payload?.data?.items, SEARCH_LABELS, q));
          setApiFor(q);
          setPhysicalHits(Array.isArray(physicalPayload?.data?.items) ? physicalPayload.data.items : []);
          setPhysicalFor(q);
        })
        .catch(() => {
          if (!cancelled) {
            setApiHits([]);
            setApiFor(q);
            setPhysicalHits([]);
            setPhysicalFor(q);
          }
        })
        .finally(() => {
          if (!cancelled) setApiPending(false);
        });
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [q, searching]);

  const merged = useMemo(() => {
    if (!searching) return [];
    const remote = apiFor === q ? apiHits : [];
    const physical = physicalFor === q ? physicalHits : [];
    return toOverlayRows(rankMegaHits(uniqueMegaGames([...physical, ...localHits, ...remote]), q));
  }, [searching, localHits, apiHits, apiFor, physicalHits, physicalFor, q]);

  const list = searching ? merged : idleItems;
  const waitingForApi = searching && (apiPending || apiFor !== q);
  const showPending = searching && merged.length === 0 && (!hubsReady || waitingForApi);
  const showEmpty = searching && hubsReady && merged.length === 0 && !showPending;
  function goToSearch(event, value = q) {
    event.preventDefault();
    const next = String(value || "").trim();
    if (next.length < 1) return;
    onClose();
    window.location.assign(`/search?q=${encodeURIComponent(next)}`);
  }

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} />

      <div className="absolute inset-0 overflow-y-auto bg-white p-3 lg:hidden">
        <div className="flex items-center gap-3">
          <form className="relative flex-1" onSubmit={(event) => goToSearch(event)}>
            <input
              autoFocus
              type="search"
              name="q"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") goToSearch(event, event.currentTarget.value);
              }}
              placeholder={FA.search}
              className="h-[42px] w-full rounded-lg border-2 border-focusblue bg-white ps-3 pe-11 text-base text-ink outline-none placeholder:text-graytext"
              {...hotjarSuppress}
            />
            <span className="absolute end-3 top-1/2 -translate-y-1/2">
              <SearchGlyph stroke="#14131A" />
            </span>
          </form>
          <button type="button" onClick={onClose} className="shrink-0 text-base text-ink">
            {FA.cancel}
          </button>
        </div>

        <div className="mb-1 mt-6">
          {searching ? null : <OverlayLabel />}
          {showEmpty ? <ShopNoResults title={FA.nothingFound} text={FA.nothingFoundHint} compact /> : null}
          {showPending ? <SearchPending /> : null}
        </div>

        <ul>
          <ResultRows items={list} desktop={false} onSelect={onClose} />
        </ul>
      </div>

      <div className="fixed left-1/2 top-3 z-[2] hidden max-h-[1200px] max-w-[1905px] -translate-x-1/2 lg:block">
        <div className="flex max-h-[530px] w-[1160px] max-w-[1857px] flex-col rounded-2xl bg-catnav">
          <div className="relative flex shrink-0 items-baseline px-6 pb-4 pt-6">
            <form className="relative grow" onSubmit={(event) => goToSearch(event)}>
              <input
                autoFocus
                type="search"
                name="q"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") goToSearch(event, event.currentTarget.value);
                }}
                placeholder={FA.search}
                className="z-[1] inline-block h-[42px] w-full overflow-clip rounded-lg bg-dropinput px-3 text-ellipsis text-base text-white outline-none placeholder:text-navgray"
                {...hotjarSuppress}
              />
              <span className="absolute end-2 top-1/2 z-[2] -translate-y-1/2">
                <SearchGlyph stroke="#FFFFFF" />
              </span>
            </form>
          </div>

          <div className="mb-4 mt-2 max-h-[440px] overflow-auto px-6">
            {searching ? null : <OverlayLabel />}
            {showEmpty ? <ShopNoResults title={FA.nothingFound} text={FA.nothingFoundHint} compact tone="dark" /> : null}
            {showPending ? <SearchPending tone="dark" /> : null}
            <div className="flex flex-col gap-2">
              <ResultRows items={list} desktop onSelect={onClose} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
