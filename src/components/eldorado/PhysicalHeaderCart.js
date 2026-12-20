"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { toFaDigits } from "../../lib/fa-digits";
import { FA } from "./data/faCopy";
import {
  PHYSICAL_CART_EVENT,
  PHYSICAL_CART_OPEN_EVENT,
  PHYSICAL_CART_CLOSE_EVENT,
  closePhysicalCartModal,
  openPhysicalCartModal,
  physicalLocalCartCount,
} from "../../lib/physical-cart-local";
import { loadNavMega, hasPhysicalMegaItems } from "./nav-mega-client";

function CartIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 7h15l-1.4 8.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.7L5.2 4H3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10" cy="20" r="1.3" fill="currentColor" />
      <circle cx="18" cy="20" r="1.3" fill="currentColor" />
    </svg>
  );
}

export default function PhysicalHeaderCart() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [count, setCount] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadNavMega("Physical").then(() => {
      if (!cancelled) setVisible(hasPhysicalMegaItems());
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!visible) {
      setCount(0);
      return undefined;
    }
    function refresh() {
      setCount(physicalLocalCartCount());
    }
    refresh();
    window.addEventListener(PHYSICAL_CART_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(PHYSICAL_CART_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [visible, pathname]);

  useEffect(() => {
    function onOpen() {
      setOpen(true);
    }
    function onClose() {
      setOpen(false);
    }
    window.addEventListener(PHYSICAL_CART_OPEN_EVENT, onOpen);
    window.addEventListener(PHYSICAL_CART_CLOSE_EVENT, onClose);
    return () => {
      window.removeEventListener(PHYSICAL_CART_OPEN_EVENT, onOpen);
      window.removeEventListener(PHYSICAL_CART_CLOSE_EVENT, onClose);
    };
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      aria-label={FA.cart}
      aria-haspopup="dialog"
      aria-expanded={open}
      onClick={() => (open ? closePhysicalCartModal() : openPhysicalCartModal())}
      className="relative flex h-[42px] w-[42px] items-center justify-center rounded-[0.625rem] text-white hover:text-brand"
    >
      <CartIcon />
      {count > 0 ? (
        <span className="absolute -end-1 top-0 block min-h-4 rounded-[0.4375rem] bg-brand px-[5px] py-[2px] text-[12px] leading-[normal] text-ink">
          {toFaDigits(count)}
        </span>
      ) : null}
    </button>
  );
}
