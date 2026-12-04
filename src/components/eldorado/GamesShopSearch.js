"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { FA } from "./data/faCopy";
import { MegaSearchField } from "./GiftMegaSearch";
import { filterMegaGames } from "../../lib/mega-gift-search";
import ShopNoResults from "./ShopNoResults";

export default function GamesShopSearch({ consoles }) {
  const rows = Array.isArray(consoles) ? consoles : [];
  const [query, setQuery] = useState("");
  const shown = useMemo(() => filterMegaGames(rows, query), [rows, query]);

  return (
    <>
      <div className="mt-6">
        <MegaSearchField query={query} onChange={setQuery} onClear={() => setQuery("")} />
      </div>
      {shown.length ? (
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {shown.map((console) => (
            <Link
              key={console.href}
              href={console.href}
              className="flex items-center gap-4 rounded-xl bg-white p-4 shadow-[0_2px_4px_rgba(9,9,11,0.05)]"
            >
              {console.img ? (
                <img src={console.img} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
              ) : null}
              <span>
                <span className="block text-[20px] font-bold">{console.name}</span>
                {console.text ? (
                  <span className="mt-1 block text-[13px] leading-5 text-graytext">{console.text}</span>
                ) : null}
              </span>
            </Link>
          ))}
        </div>
      ) : (
        <div className="mt-6">
          <ShopNoResults title={FA.nothingFound} text={FA.nothingFoundHint} />
        </div>
      )}
    </>
  );
}
