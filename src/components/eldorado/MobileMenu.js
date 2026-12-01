"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { CATEGORY_NAV, FA } from "./data/faCopy";
import MobileCategorySheet from "./MobileCategorySheet";
import { hasPhysicalMegaItems, loadNavMega, prefetchNavMegas } from "./nav-mega-client";

function ChevronRight() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 5l14 14M19 5 5 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export default function MobileMenu({ onClose }) {
  const [openCategory, setOpenCategory] = useState(null);
  const [, setNavTick] = useState(0);

  useEffect(() => {
    const keys = CATEGORY_NAV.filter((item) => item.mega !== false).map((item) => item.key);
    prefetchNavMegas(keys);
    loadNavMega("Physical").finally(() => setNavTick((n) => n + 1));
  }, []);

  const navItems = CATEGORY_NAV.filter((item) => item.key !== "Physical" || hasPhysicalMegaItems());

  const sheet = openCategory ? (
    <MobileCategorySheet
      category={openCategory}
      onBack={() => setOpenCategory(null)}
      onClose={onClose}
    />
  ) : (
    <div
      className="shop-sheet-in fixed inset-0 z-[70] overflow-y-auto bg-white"
      role="dialog"
      aria-modal="true"
      aria-labelledby="shop-categories-title"
    >
      <div className="relative flex h-14 items-center justify-center px-4">
        <p id="shop-categories-title" className="text-base font-bold text-ink">
          {FA.categories}
        </p>
        <button
          type="button"
          aria-label={FA.close}
          onClick={onClose}
          className="absolute end-2 flex h-10 w-10 items-center justify-center text-ink"
        >
          <CloseIcon />
        </button>
      </div>

      <ul className="px-4 pt-1">
        {navItems.map((category) => (
          <li key={category.key} className="mb-2">
            {category.mega === false ? (
              <Link
                href={category.href}
                onClick={onClose}
                prefetch
                className="flex h-14 w-full items-center justify-between rounded-lg bg-badgebg px-5 text-start text-base text-ink"
              >
                {category.label}
                <span className="text-ink rtl:rotate-180">
                  <ChevronRight />
                </span>
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setOpenCategory(category)}
                className="flex h-14 w-full items-center justify-between rounded-lg bg-badgebg px-5 text-start text-base text-ink"
              >
                {category.label}
                <span className="text-ink rtl:rotate-180">
                  <ChevronRight />
                </span>
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );

  if (typeof document === "undefined") return sheet;
  return createPortal(sheet, document.body);
}
