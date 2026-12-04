"use client";

import { useState } from "react";
import { addPhysicalCart } from "../../actions/physical.actions";
import { commerceItem, trackAddToCart } from "../../lib/ga-events";

const controlClass = "min-h-10 w-full rounded-md border border-cardborder bg-white px-3 py-2 text-sm text-nav";

export default function PhysicalAddToCart({ productId, variationId, maxQty, nextPath, itemName = "", priceToman = 0, itemCategory = "physical" }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const stock = Number(maxQty) || 0;
  const inStock = stock > 0;

  async function onSubmit(event) {
    event.preventDefault();
    if (!inStock || busy) return;
    const form = event.currentTarget;
    const quantity = form.quantity?.value;
    setBusy(true);
    setMessage("");
    const result = await addPhysicalCart({ productId, variationId, quantity });
    if (result?.unauthorized) {
      window.location.href = `/login?next=${encodeURIComponent(nextPath || "/physical")}`;
      return;
    }
    setBusy(false);
    if (!result?.ok) {
      setMessage(result?.message || "");
      return;
    }
    const qty = Math.max(1, Math.trunc(Number(quantity) || 1));
    trackAddToCart(
      commerceItem({
        item_id: variationId || productId,
        item_name: itemName || "محصول فیزیکی",
        item_category: itemCategory,
        priceToman,
        quantity: qty,
      }),
    );
    setMessage(result.message || "");
  }

  return (
    <form className="px-4 pb-1 lg:px-6 lg:pb-4" onSubmit={onSubmit}>
      <label className="mb-3 block text-start text-sm text-graytext">
        <span className="mb-1 block font-bold text-nav">تعداد</span>
        <input
          name="quantity"
          type="number"
          min="1"
          max={inStock ? stock : undefined}
          defaultValue="1"
          disabled={!inStock || busy}
          className={controlClass}
        />
      </label>
      <button
        type="submit"
        disabled={!inStock || busy}
        aria-label="افزودن به سبد"
        className="block w-full rounded-lg bg-darkbtn py-3 text-center text-[16px] font-bold leading-[24px] text-white disabled:opacity-60"
      >
        افزودن به سبد
      </button>
      {message ? <p className="mt-2 text-start text-sm text-graytext">{message}</p> : null}
    </form>
  );
}
