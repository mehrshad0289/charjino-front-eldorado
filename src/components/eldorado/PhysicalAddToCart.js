"use client";

import { useEffect, useState } from "react";
import { commerceItem, trackAddToCart } from "../../lib/ga-events";
import { toFaDigits } from "../../lib/fa-digits";
import {
  PHYSICAL_CART_EVENT,
  addPhysicalLocalCart,
  findPhysicalLocalCartRow,
  removePhysicalLocalCartRow,
  setPhysicalLocalCartQty,
} from "../../lib/physical-cart-local";

export default function PhysicalAddToCart({
  productId,
  variationId,
  maxQty,
  itemName = "",
  priceToman = 0,
  itemCategory = "physical",
  image = "",
  slug = "",
  variation = "",
}) {
  const [message, setMessage] = useState("");
  const [qty, setQty] = useState(0);
  const stock = Number(maxQty) || 0;
  const inStock = stock > 0;
  const rowId = `${productId}-${variationId}`;
  const inCart = qty > 0;

  useEffect(() => {
    function refresh() {
      const row = findPhysicalLocalCartRow(productId, variationId);
      setQty(row ? Math.max(0, Number(row.quantity) || 0) : 0);
    }
    refresh();
    window.addEventListener(PHYSICAL_CART_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(PHYSICAL_CART_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [productId, variationId]);

  function onAdd() {
    if (!inStock) return;
    setMessage("");
    const result = addPhysicalLocalCart({
      productId,
      variationId,
      maxQty: stock,
      name: itemName,
      price: priceToman,
      image,
      slug,
      variation,
    });
    if (!result?.ok) {
      setMessage(result?.message || "");
      return;
    }
    trackAddToCart(
      commerceItem({
        item_id: variationId || productId,
        item_name: itemName || "محصول فیزیکی",
        item_category: itemCategory,
        priceToman,
        quantity: 1,
      }),
    );
    setMessage(result.message || "محصول مورد نظر به سبد خرید شما اضافه شد");
  }

  function changeQty(next) {
    setMessage("");
    if (next < 1) {
      const result = removePhysicalLocalCartRow(rowId);
      setMessage(result.message || "محصول مورد نظر از سبد خرید پاک شد");
      return;
    }
    if (next > stock) {
      setMessage("تعداد وارد شده بیشتر از موجودی محصول میباشد");
      return;
    }
    const result = setPhysicalLocalCartQty(rowId, next);
    if (!result?.ok) setMessage(result?.message || "");
  }

  return (
    <div className="flex flex-col gap-2 pt-1">
      <div className="flex items-center justify-between gap-3">
        {inCart ? (
          <p className="w-full rounded-lg py-3 text-center text-sm font-medium text-nav">محصول به سبد خرید شما اضافه گردید</p>
        ) : (
          <button
            type="button"
            disabled={!inStock}
            aria-label="افزودن به سبد"
            onClick={onAdd}
            className="w-full rounded-lg bg-darkbtn py-3 text-center text-sm font-bold text-white disabled:opacity-60"
          >
            {inStock ? "افزودن به سبد" : "ناموجود"}
          </button>
        )}
        {inCart ? (
          <div className="flex items-center gap-2">
            <div className="flex h-[42px] w-fit items-center overflow-hidden rounded-lg border-2 border-inputgray bg-inputgray">
              <button
                type="button"
                aria-label="افزایش تعداد"
                disabled={qty >= stock}
                onClick={() => changeQty(qty + 1)}
                className="flex h-full w-10 items-center justify-center text-[18px] font-bold disabled:opacity-40"
              >
                +
              </button>
              <span className="px-2 text-sm font-bold text-nav sm:px-4">{toFaDigits(qty)}</span>
              <button
                type="button"
                aria-label="کاهش تعداد"
                disabled={qty <= 1}
                onClick={() => changeQty(qty - 1)}
                className="flex h-full w-10 items-center justify-center text-[18px] font-bold disabled:opacity-40"
              >
                −
              </button>
            </div>
            <button
              type="button"
              aria-label="حذف از سبد"
              onClick={() => changeQty(0)}
              className="text-sm text-graytext hover:text-ink"
            >
              حذف
            </button>
          </div>
        ) : null}
      </div>
      {message ? <p className="text-start text-sm text-graytext">{message}</p> : null}
    </div>
  );
}
