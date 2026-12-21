"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PhysicalCartView from "./PhysicalCartView";
import { FA } from "./data/faCopy";
import { PHYSICAL_CART_EVENT, readPhysicalLocalCart } from "../../lib/physical-cart-local";

export default function PhysicalCartPageClient() {
  const [ready, setReady] = useState(false);
  const [count, setCount] = useState(0);

  useEffect(() => {
    function refresh() {
      setCount(readPhysicalLocalCart().length);
      setReady(true);
    }
    refresh();
    window.addEventListener(PHYSICAL_CART_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(PHYSICAL_CART_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1100px] px-4 py-8 text-start lg:px-6">
      <h1 className="mb-4 text-2xl font-bold">{FA.cart}</h1>
      {!ready ? null : count === 0 ? (
        <>
          <p className="text-[14px] text-graytext">{FA.cartEmptyHint}</p>
          <Link href="/physical" className="mt-6 inline-flex min-h-[42px] items-center justify-center rounded-lg bg-brand px-5 text-[14px] font-bold text-ink">
            {FA.continueShopping}
          </Link>
        </>
      ) : (
        <PhysicalCartView embedded />
      )}
    </div>
  );
}
