"use client";

import { useEffect } from "react";
import Link from "next/link";
import { FA } from "./data/faCopy";
import { openPhysicalCartModal } from "../../lib/physical-cart-local";

export default function PhysicalCartPageClient() {
  useEffect(() => {
    const id = window.requestAnimationFrame(() => openPhysicalCartModal());
    return () => window.cancelAnimationFrame(id);
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 text-start lg:px-6">
      <h1 className="mb-4 text-2xl font-bold">{FA.cart}</h1>
      <p className="text-[14px] text-graytext">{FA.cartEmptyHint}</p>
      <Link href="/physical" className="mt-6 inline-flex min-h-[42px] items-center justify-center rounded-lg bg-brand px-5 text-[14px] font-bold text-ink">
        {FA.continueShopping}
      </Link>
    </div>
  );
}
