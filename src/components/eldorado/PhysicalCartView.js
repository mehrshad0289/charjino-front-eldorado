"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import OfferPrice from "./OfferPrice";
import ShopNoResults from "./ShopNoResults";
import { FA } from "./data/faCopy";
import { toFaDigits } from "../../lib/fa-digits";
import { physicalMediaSrc, physicalProductPath } from "../../lib/physical-path";
import {
  PHYSICAL_CART_EVENT,
  physicalLocalCartSubtotal,
  readPhysicalLocalCart,
  removePhysicalLocalCartRow,
  setPhysicalLocalCartQty,
} from "../../lib/physical-cart-local";

const BRAND_BTN =
  "inline-flex min-h-[42px] w-full items-center justify-center rounded-lg bg-brand px-5 text-[14px] font-bold text-ink disabled:opacity-60";

function displayRows(rows) {
  return rows.map((row) => ({
    ...row,
    href: row.slug ? physicalProductPath(row.slug, row.variationId) : "/physical",
    img: physicalMediaSrc(row.image),
  }));
}

function CloseIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 5l14 14M19 5 5 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 7h16M9 7V5h6v2M8 7l1 13h6l1-13"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function PhysicalCartView({ onClose, embedded = false }) {
  const [rows, setRows] = useState([]);
  const [ready, setReady] = useState(false);
  const [busyKey, setBusyKey] = useState("");
  const [rowError, setRowError] = useState("");

  function refreshLocal() {
    setRows(displayRows(readPhysicalLocalCart()));
  }

  useEffect(() => {
    refreshLocal();
    setReady(true);
    window.addEventListener(PHYSICAL_CART_EVENT, refreshLocal);
    window.addEventListener("storage", refreshLocal);
    return () => {
      window.removeEventListener(PHYSICAL_CART_EVENT, refreshLocal);
      window.removeEventListener("storage", refreshLocal);
    };
  }, []);

  function changeQty(row, nextQty) {
    if (busyKey || nextQty < 1) return;
    setBusyKey(row.id);
    const result = setPhysicalLocalCartQty(row.id, nextQty);
    setRowError(result?.ok ? "" : result?.message || "درخواست انجام نشد");
    setBusyKey("");
  }

  function removeRow(row) {
    if (busyKey) return;
    setBusyKey(row.id);
    removePhysicalLocalCartRow(row.id);
    setRowError("");
    setBusyKey("");
  }

  const items = rows.filter((row) => row?.id);
  const empty = ready && items.length === 0;
  const localSubtotal = physicalLocalCartSubtotal();

  return (
    <div className={`flex flex-col bg-white text-ink ${embedded ? "rounded-lg shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px]" : "h-dvh"}`}>
      <div className="flex h-14 shrink-0 items-center justify-between border-b-[0.8px] border-cardborder px-4">
        <h2 id="physical-cart-title" className="text-start text-sm font-bold">
          {FA.cartYours} ({toFaDigits(items.length)})
        </h2>
        {embedded ? null : (
          <button
            type="button"
            aria-label={FA.close}
            onClick={() => onClose?.()}
            className="flex h-10 w-10 items-center justify-center text-ink"
          >
            <CloseIcon />
          </button>
        )}
      </div>

      {!ready ? (
        <p className="px-4 py-6 text-start text-[14px] text-graytext">در حال بارگذاری سبد خرید...</p>
      ) : empty ? (
        <div className="flex-1 overflow-y-auto px-4">
          <ShopNoResults title={FA.cartEmpty} text={FA.cartEmptyHint} compact />
          <Link
            href="/physical"
            onClick={() => onClose?.()}
            className={`${BRAND_BTN} mt-2`}
          >
            {FA.continueShopping}
          </Link>
        </div>
      ) : (
        <>
          <div className="min-h-0 flex-1 overflow-y-auto px-4">
            {rowError ? <p className="pt-3 text-start text-[14px] text-red-600">{rowError}</p> : null}
            <ul className="divide-y divide-cardborder pb-4">
              {items.map((row) => (
                <li key={row.id} className="flex gap-3 py-5">
                  <Link
                    href={row.href}
                    onClick={() => onClose?.()}
                    className="h-[102px] w-[102px] shrink-0 overflow-hidden rounded-lg bg-badgebg sm:h-[140px] sm:w-[140px]"
                  >
                    {row.img ? (
                      <img alt="" src={row.img} className="h-full w-full object-contain" loading="lazy" />
                    ) : null}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={row.href}
                        onClick={() => onClose?.()}
                        className="min-w-0 text-start text-sm font-bold leading-5"
                      >
                        {row.name}
                      </Link>
                      <button
                        type="button"
                        aria-label="حذف"
                        disabled={Boolean(busyKey)}
                        onClick={() => removeRow(row)}
                        className="shrink-0 text-graytext hover:text-ink disabled:opacity-40"
                      >
                        <TrashIcon />
                      </button>
                    </div>
                    {row.variation ? (
                      <p className="mt-1 text-start text-sm text-graytext">{row.variation}</p>
                    ) : null}
                    <div className="mt-auto flex items-end justify-between gap-2 pt-3">
                      <OfferPrice amount={row.price * row.quantity} className="text-sm font-bold" />
                      <div className="flex h-[42px] w-[132px] items-center overflow-hidden rounded-lg border-2 border-inputgray bg-inputgray">
                        <button
                          type="button"
                          aria-label="افزایش تعداد"
                          disabled={Boolean(busyKey) || (row.maxQty > 0 && row.quantity >= row.maxQty)}
                          onClick={() => changeQty(row, row.quantity + 1)}
                          className="flex h-full w-10 items-center justify-center text-[18px] font-bold disabled:opacity-40"
                        >
                          +
                        </button>
                        <span className="flex-1 text-center text-[14px] font-bold" aria-live="polite">
                          {toFaDigits(row.quantity)}
                        </span>
                        <button
                          type="button"
                          aria-label="کاهش تعداد"
                          disabled={Boolean(busyKey) || row.quantity <= 1}
                          onClick={() => changeQty(row, row.quantity - 1)}
                          className="flex h-full w-10 items-center justify-center text-[18px] font-bold disabled:opacity-40"
                        >
                          −
                        </button>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className="shrink-0 border-t-[0.8px] border-cardborder bg-white p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="font-bold">{FA.cartTotal}</p>
              <OfferPrice amount={localSubtotal} className="text-sm font-bold" />
            </div>
            <Link href="/physical/checkout" onClick={() => onClose?.()} className={BRAND_BTN}>
              {FA.continuePayment}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
