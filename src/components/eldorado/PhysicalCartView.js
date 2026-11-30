"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import OfferPrice from "./OfferPrice";
import ShopNoResults from "./ShopNoResults";
import { FA } from "./data/faCopy";
import { toFaDigits } from "../../lib/fa-digits";
import { hotjarSuppress } from "@/lib/hotjar";
import {
  applyPhysicalCoupon,
  clearPhysicalCart,
  removePhysicalCartRow,
  updatePhysicalCartQuantity,
} from "../../actions/physical.actions";

const LOGIN = "/login?next=/physical/cart";
const CARD =
  "rounded-lg bg-white p-[14px] text-[14px] leading-[21px] shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px,rgba(9,9,11,0.02)_0px_12px_8px_0px]";
const BRAND_BTN =
  "inline-flex min-h-[42px] items-center justify-center rounded-lg bg-brand px-5 text-[14px] font-bold text-ink disabled:opacity-60";
const GHOST_BTN =
  "inline-flex min-h-[42px] items-center justify-center rounded-lg border-2 border-ink px-5 text-[14px] font-bold disabled:opacity-60";
const FIELD =
  "h-[42px] w-full rounded-lg border-2 border-inputgray bg-inputgray px-3 text-[14px] outline-none placeholder:text-filtertext focus:border-focusblue focus:bg-white";

function goLogin() {
  window.location.href = LOGIN;
}

export default function PhysicalCartView({ rows, preview }) {
  const router = useRouter();
  const items = Array.isArray(rows) ? rows.filter((row) => row?.id) : [];
  const empty = items.length === 0;
  const [busyKey, setBusyKey] = useState("");
  const [rowError, setRowError] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponNotice, setCouponNotice] = useState("");

  async function afterAction(result, onOk, setError) {
    if (result?.unauthorized) {
      goLogin();
      return false;
    }
    if (!result?.ok) {
      setError(result?.message || "درخواست انجام نشد");
      return false;
    }
    setError("");
    onOk?.(result);
    await router.refresh();
    return true;
  }

  async function changeQty(row, nextQty) {
    if (busyKey || nextQty < 1) return;
    setBusyKey(row.id);
    setRowError("");
    await afterAction(await updatePhysicalCartQuantity(row.id, nextQty), null, setRowError);
    setBusyKey("");
  }

  async function removeRow(row) {
    if (busyKey) return;
    setBusyKey(row.id);
    setRowError("");
    await afterAction(await removePhysicalCartRow(row.id), null, setRowError);
    setBusyKey("");
  }

  async function clearCart() {
    if (busyKey) return;
    setBusyKey("clear");
    setRowError("");
    await afterAction(await clearPhysicalCart(), null, setRowError);
    setBusyKey("");
  }

  async function applyCoupon() {
    const code = couponInput.trim();
    if (busyKey) return;
    if (!code) {
      setCouponError(FA.couponPlaceholder);
      setCouponNotice("");
      return;
    }
    setBusyKey("coupon");
    setCouponError("");
    setCouponNotice("");
    const result = await applyPhysicalCoupon(code);
    const ok = await afterAction(result, () => {
      setCouponNotice(result?.data?.message || FA.couponApplied);
      setCouponInput("");
    }, setCouponError);
    if (!ok) setCouponNotice("");
    setBusyKey("");
  }

  return (
    <div className="mx-auto w-full max-w-[1208px] px-4 py-8 lg:px-6">
      <h1 className="mb-6 text-start text-2xl font-bold">سبد خرید</h1>
      {empty ? (
        <ShopNoResults title="سبد خرید شما خالی است." text={FA.nothingFoundHint} />
      ) : (
        <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
          <div className="flex min-w-0 flex-col gap-4">
            {rowError ? <p className="text-start text-[14px] text-red-600">{rowError}</p> : null}
            <ul className="flex flex-col gap-4">
              {items.map((row) => (
                <li key={row.id}>
                  <article className={CARD}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 text-start">
                        <a href={row.href} className="block truncate text-[16px] font-bold leading-6">
                          {row.name}
                        </a>
                        {row.variation ? (
                          <p className="mt-1 text-[14px] leading-5 text-graytext">{row.variation}</p>
                        ) : null}
                        <div className="mt-2">
                          <OfferPrice amount={row.price} />
                        </div>
                      </div>
                      {row.img ? (
                        <img
                          alt=""
                          src={row.img}
                          className="h-[58px] w-[58px] shrink-0 rounded-sm object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span className="h-[58px] w-[58px] shrink-0 rounded-sm bg-badgebg" />
                      )}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-nav">تعداد</span>
                        <div className="flex h-[42px] w-[132px] items-center overflow-hidden rounded-lg border-2 border-inputgray bg-inputgray">
                          <button
                            type="button"
                            aria-label="کاهش تعداد"
                            disabled={Boolean(busyKey) || row.quantity <= 1}
                            onClick={() => void changeQty(row, row.quantity - 1)}
                            className="flex h-full w-10 items-center justify-center text-[18px] font-bold disabled:opacity-40"
                          >
                            −
                          </button>
                          <span className="flex-1 text-center text-[14px] font-bold" aria-live="polite">
                            {toFaDigits(row.quantity)}
                          </span>
                          <button
                            type="button"
                            aria-label="افزایش تعداد"
                            disabled={Boolean(busyKey)}
                            onClick={() => void changeQty(row, row.quantity + 1)}
                            className="flex h-full w-10 items-center justify-center text-[18px] font-bold disabled:opacity-40"
                          >
                            +
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(busyKey)}
                        onClick={() => void removeRow(row)}
                        className={GHOST_BTN}
                      >
                        حذف
                      </button>
                    </div>
                  </article>
                </li>
              ))}
            </ul>
            <button type="button" disabled={Boolean(busyKey)} onClick={() => void clearCart()} className={GHOST_BTN}>
              خالی کردن سبد
            </button>
          </div>

          <aside className={`flex flex-col gap-4 lg:sticky lg:top-[var(--shop-header-h)] ${CARD}`}>
            <div className="flex flex-col gap-2 text-start">
              <span className="block text-sm font-bold text-nav">{FA.haveDiscountCode}</span>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  name="couponCode"
                  autoComplete="off"
                  spellCheck={false}
                  dir="auto"
                  maxLength={32}
                  disabled={Boolean(busyKey)}
                  placeholder={FA.couponPlaceholder}
                  value={couponInput}
                  onChange={(event) => {
                    setCouponInput(event.target.value);
                    setCouponError("");
                    setCouponNotice("");
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      void applyCoupon();
                    }
                  }}
                  className={FIELD}
                  {...hotjarSuppress}
                />
                <button
                  type="button"
                  disabled={Boolean(busyKey)}
                  onClick={() => void applyCoupon()}
                  className={`${BRAND_BTN} shrink-0`}
                >
                  {FA.couponApply}
                </button>
              </div>
              {couponError ? <p className="text-[14px] text-red-600">{couponError}</p> : null}
              {couponNotice ? <p className="text-[14px] text-graytext">{couponNotice}</p> : null}
              {preview?.coupon?.code ? (
                <p className="text-[14px] text-nav">
                  <span className="font-bold" dir="auto">
                    {preview.coupon.code}
                  </span>
                  {preview.coupon.discount_amount > 0 ? (
                    <span className="text-graytext">
                      {" "}
                      · {FA.discount} <OfferPrice amount={preview.coupon.discount_amount} className="text-[14px] font-bold" />
                    </span>
                  ) : null}
                </p>
              ) : null}
            </div>

            {preview ? (
              <dl className="space-y-2 border-t-[0.8px] border-cardborder pt-4 text-[14px]">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-graytext">جمع</dt>
                  <dd>
                    <OfferPrice amount={preview.subtotal} className="text-[14px] font-bold" />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-graytext">مالیات</dt>
                  <dd>
                    <OfferPrice amount={preview.tax} className="text-[14px] font-bold" />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-graytext">ارسال</dt>
                  <dd>
                    <OfferPrice amount={preview.delivery_amount} className="text-[14px] font-bold" />
                  </dd>
                </div>
                {preview.discount_amount > 0 ? (
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-graytext">{FA.discount}</dt>
                    <dd>
                      <OfferPrice amount={preview.discount_amount} className="text-[14px] font-bold" />
                    </dd>
                  </div>
                ) : null}
                <div className="flex items-center justify-between gap-3 border-t-[0.8px] border-cardborder pt-2">
                  <dt className="font-bold">{FA.payable}</dt>
                  <dd>
                    <OfferPrice amount={preview.paying_amount} />
                  </dd>
                </div>
              </dl>
            ) : null}

            <a href="/physical/checkout" className={BRAND_BTN}>
              تسویه
            </a>
          </aside>
        </div>
      )}
    </div>
  );
}
