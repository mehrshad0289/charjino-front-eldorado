"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { removePhysicalWishlist } from "../../actions/physical.actions";
import PhysicalProductCard from "./PhysicalProductCard";
import { physicalFirstPricedVariation, physicalProductPath } from "../../lib/physical-path";

export default function PhysicalWishlistList({ products = [] }) {
  const router = useRouter();
  const [busy, setBusy] = useState("");

  async function remove(slug) {
    if (!slug || busy) return;
    setBusy(slug);
    await removePhysicalWishlist(slug);
    setBusy("");
    router.refresh();
  }

  return (
    <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
      {products.map((product) => {
        const variation = physicalFirstPricedVariation(product);
        const href = physicalProductPath(product?.slug, variation?.id);
        return (
          <div key={product.slug || product.id} className="flex flex-col gap-2">
            <PhysicalProductCard product={product} variation={variation} />
            <button
              type="button"
              disabled={busy === product.slug}
              onClick={() => void remove(product.slug)}
              className="text-start text-[14px] font-bold text-linkblue disabled:opacity-50"
            >
              حذف از علاقه‌مندی‌ها
            </button>
            <a href={href} className="sr-only">
              {product.name}
            </a>
          </div>
        );
      })}
    </div>
  );
}
