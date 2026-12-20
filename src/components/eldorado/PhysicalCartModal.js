"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import PhysicalCartView from "./PhysicalCartView";
import {
  PHYSICAL_CART_CLOSE_EVENT,
  PHYSICAL_CART_OPEN_EVENT,
  closePhysicalCartModal,
} from "../../lib/physical-cart-local";

export default function PhysicalCartModal() {
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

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

  useEffect(() => {
    if (pathRef.current === pathname) return;
    pathRef.current = pathname;
    closePhysicalCartModal();
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = "hidden";
    function onKey(event) {
      if (event.key === "Escape") closePhysicalCartModal();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      html.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!mounted || !open) return null;

  const sheet = (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-labelledby="physical-cart-title">
      <div className="shop-backdrop-in absolute inset-0 bg-black/40" onClick={() => closePhysicalCartModal()} />
      <div className="shop-sheet-in absolute inset-y-0 start-0 flex w-full max-w-[420px] flex-col bg-white shadow-[rgba(9,9,11,0.12)_0px_8px_24px_0px]">
        <PhysicalCartView onClose={() => closePhysicalCartModal()} />
      </div>
    </div>
  );

  return createPortal(sheet, document.body);
}
