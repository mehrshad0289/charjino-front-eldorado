"use client";

import { useEffect, useMemo, useState } from "react";
import OfferPrice from "../../../components/eldorado/OfferPrice";
import EldSelect from "../../../components/eldorado/EldSelect";
import { FA } from "../../../components/eldorado/data/faCopy";
import { toFaDigits } from "../../../lib/fa-digits";
import { hotjarSuppress } from "@/lib/hotjar";
import { commerceItem, trackBeginCheckout } from "../../../lib/ga-events";
import { physicalMediaSrc, physicalProductPath } from "../../../lib/physical-path";
import {
  openPhysicalCartModal,
  readPhysicalLocalCart,
  readPhysicalLocalCoupon,
  writePhysicalLocalCoupon,
} from "../../../lib/physical-cart-local";
import {
  applyPhysicalCoupon,
  createPhysicalAddress,
  deletePhysicalAddress,
  loadPhysicalCities,
  placePhysicalCheckout,
  syncPhysicalLocalCart,
  updatePhysicalAddress,
} from "../../../actions/physical.actions";

const LOGIN = "/login?next=/physical/checkout";
const CARD = "rounded-lg bg-white p-6 shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px]";
const BRAND_BTN =
  "inline-flex min-h-[42px] items-center justify-center rounded-lg bg-brand px-5 text-[14px] font-bold text-ink disabled:opacity-60";
const GHOST_BTN =
  "inline-flex min-h-[42px] items-center justify-center rounded-lg border-2 border-ink px-5 text-[14px] font-bold disabled:opacity-60";
const FIELD =
  "h-[42px] w-full rounded-lg border-2 border-inputgray bg-inputgray px-3 text-[14px] outline-none placeholder:text-filtertext focus:border-focusblue focus:bg-white";
const AREA =
  "min-h-[84px] w-full rounded-lg border-2 border-inputgray bg-inputgray px-3 py-2 text-[14px] outline-none placeholder:text-filtertext focus:border-focusblue focus:bg-white";

const EMPTY_FORM = {
  name: "",
  cellphone: "",
  province: "",
  city: "",
  address: "",
  postal_code: "",
  province_id: 0,
  city_id: 0,
};

function goLogin() {
  window.location.href = LOGIN;
}

function serializeAddress(row) {
  const id = Number(row?.id);
  if (!id) return null;
  return {
    id,
    name: String(row.name || ""),
    cellphone: String(row.cellphone || ""),
    address: String(row.address || ""),
    postal_code: String(row.postal_code || ""),
    province_id: Number(row.province_id) || 0,
    city_id: Number(row.city_id) || 0,
    province_name: String(row.province_name || ""),
    city_name: String(row.city_name || ""),
  };
}

function formFromAddress(row) {
  return {
    name: row?.name || "",
    cellphone: row?.cellphone || "",
    province: row?.province_name || "",
    city: row?.city_name || "",
    address: row?.address || "",
    postal_code: row?.postal_code || "",
    province_id: Number(row?.province_id) || 0,
    city_id: Number(row?.city_id) || 0,
  };
}

function goRedirect(url) {
  const next = String(url || "").trim();
  if (!next) return false;
  if (/^https?:\/\//i.test(next) || next.startsWith("/")) {
    window.location.href = next;
    return true;
  }
  return false;
}

function Label({ children, htmlFor }) {
  return (
    <label htmlFor={htmlFor} className="block text-start text-sm text-graytext">
      {children}
    </label>
  );
}

function addressLabel(row) {
  const place = [row.city_name, row.province_name].filter(Boolean).join("، ");
  return [row.name, place || row.address].filter(Boolean).join(" — ");
}

export default function CheckoutForm({ rows, preview, addresses, provinces, signedIn = false, onPreview }) {
  const items = Array.isArray(rows) ? rows.filter((row) => row?.id) : [];
  const provinceOptions = Array.isArray(provinces) ? provinces.filter((row) => row?.id && row?.name) : [];
  const useSelect = provinceOptions.length > 0;

  const initialList = useMemo(
    () => (Array.isArray(addresses) ? addresses.map(serializeAddress).filter(Boolean) : []),
    [addresses],
  );
  const [list, setList] = useState(initialList);
  const [selectedId, setSelectedId] = useState(initialList[0]?.id || 0);
  const [editingId, setEditingId] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [cities, setCities] = useState([]);
  const [busyKey, setBusyKey] = useState("");
  const [message, setMessage] = useState("");
  const [accepted, setAccepted] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponNotice, setCouponNotice] = useState("");
  const selected = list.find((row) => row.id === selectedId) || null;

  useEffect(() => {
    setList(initialList);
    setSelectedId((current) => {
      if (current && initialList.some((row) => row.id === current)) return current;
      return initialList[0]?.id || 0;
    });
  }, [initialList]);

  useEffect(() => {
    const gaItems = items
      .map((row) =>
        commerceItem({
          item_id: row.id,
          item_name: row.name,
          item_category: "physical",
          priceToman: row.price,
          quantity: row.quantity,
        }),
      )
      .filter(Boolean);
    if (!gaItems.length) return undefined;
    trackBeginCheckout({
      items: gaItems,
      valueToman: Number(preview?.paying_amount) || 0,
      coupon: preview?.coupon?.code,
    });
    return undefined;
  }, []);

  useEffect(() => {
    if (!useSelect || !form.province_id) {
      setCities([]);
      return undefined;
    }
    let cancelled = false;
    (async () => {
      const result = await loadPhysicalCities(form.province_id);
      if (cancelled) return;
      if (result?.unauthorized) {
        goLogin();
        return;
      }
      setCities(result?.ok ? result.data : []);
    })();
    return () => {
      cancelled = true;
    };
  }, [useSelect, form.province_id]);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setMessage("");
  }

  function openCreate() {
    setEditingId(0);
    setForm(EMPTY_FORM);
    setCities([]);
    setFormOpen(true);
    setMessage("");
  }

  function openEdit(row) {
    setEditingId(row.id);
    setForm(formFromAddress(row));
    setFormOpen(true);
    setMessage("");
  }

  function closeForm() {
    setFormOpen(false);
    setEditingId(0);
    setForm(EMPTY_FORM);
    setMessage("");
  }

  function afterAuth(result) {
    if (result?.unauthorized) {
      goLogin();
      return false;
    }
    if (!result?.ok) {
      setMessage(result?.message || "درخواست انجام نشد");
      return false;
    }
    setMessage("");
    return true;
  }

  async function saveAddress(event) {
    event.preventDefault();
    if (busyKey) return;
    if (useSelect && (!form.province_id || !form.city_id)) {
      setMessage("استان و شهر را انتخاب کنید");
      return;
    }
    setBusyKey("save");
    const result = editingId
      ? await updatePhysicalAddress(editingId, form)
      : await createPhysicalAddress(form);
    setBusyKey("");
    if (!afterAuth(result)) return;
    const saved = serializeAddress(result.data);
    if (!saved) return;
    setList((current) => {
      const without = current.filter((row) => row.id !== saved.id);
      return [saved, ...without];
    });
    setSelectedId(saved.id);
    closeForm();
  }

  async function removeAddress(row) {
    if (busyKey) return;
    setBusyKey(`del-${row.id}`);
    const result = await deletePhysicalAddress(row.id);
    setBusyKey("");
    if (!afterAuth(result)) return;
    const next = list.filter((item) => item.id !== row.id);
    setList(next);
    if (selectedId === row.id) setSelectedId(next[0]?.id || 0);
    if (editingId === row.id) closeForm();
  }

  async function applyCoupon() {
    if (!signedIn) {
      goLogin();
      return;
    }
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
    const local = readPhysicalLocalCart();
    const synced = await syncPhysicalLocalCart(local, "");
    if (synced?.unauthorized) {
      goLogin();
      return;
    }
    if (!synced?.ok) {
      setCouponError(synced?.message || "درخواست انجام نشد");
      setBusyKey("");
      return;
    }
    const result = await applyPhysicalCoupon(code);
    if (result?.unauthorized) {
      goLogin();
      return;
    }
    if (!result?.ok) {
      setCouponError(result?.message || "درخواست انجام نشد");
      setBusyKey("");
      return;
    }
    writePhysicalLocalCoupon(code);
    setCouponNotice(result?.data?.message || FA.couponApplied);
    setCouponInput("");
    const previewResult = await syncPhysicalLocalCart(local, code);
    if (previewResult?.ok) onPreview?.(previewResult.data);
    setBusyKey("");
  }

  async function pay() {
    if (busyKey) return;
    if (!signedIn) {
      goLogin();
      return;
    }
    if (!selectedId) {
      setMessage("انتخاب آدرس تحویل سفارش الزامی می باشد");
      return;
    }
    if (!accepted) {
      setMessage("برای ادامه، شرایط خرید را بپذیر.");
      return;
    }
    setBusyKey("pay");
    const local = readPhysicalLocalCart();
    const synced = await syncPhysicalLocalCart(local, readPhysicalLocalCoupon());
    if (!afterAuth(synced)) {
      setBusyKey("");
      return;
    }
    const result = await placePhysicalCheckout({ address_id: selectedId });
    if (!afterAuth(result)) {
      setBusyKey("");
      return;
    }
    if (goRedirect(result.data?.redirectUrl)) return;
    setBusyKey("");
    setMessage(result.data?.message || "درخواست انجام نشد");
  }

  return (
    <>
      <main className="mx-auto grid w-full max-w-[1100px] gap-6 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_420px]">
        <section className={CARD}>
          <h1 className="text-[24px] font-bold">تسویه امن</h1>
          <ul className="mt-6 flex flex-col gap-4">
            {items.map((row) => {
              const img = physicalMediaSrc(row.image);
              const href = row.slug ? physicalProductPath(row.slug, row.variationId) : "/physical";
              return (
                <li key={row.id} className="flex items-start gap-4">
                  {img ? (
                    <img alt="" src={img} className="h-[72px] w-[72px] rounded-lg object-contain" />
                  ) : (
                    <span className="h-[72px] w-[72px] rounded-lg bg-badgebg" />
                  )}
                  <div className="min-w-0 flex-1">
                    <a href={href} className="block text-[18px] font-bold">
                      {row.name}
                    </a>
                    {row.variation ? <p className="mt-1 text-[14px] text-graytext">{row.variation}</p> : null}
                    <p className="mt-1 text-[14px] text-graytext">تعداد {toFaDigits(row.quantity)}</p>
                    <div className="mt-2">
                      <OfferPrice amount={row.price} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="mt-8">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-start text-[16px] font-bold">آدرس تحویل سفارش</h2>
              {signedIn ? (
                <button type="button" disabled={Boolean(busyKey)} onClick={openCreate} className={GHOST_BTN}>
                  آدرس جدید
                </button>
              ) : null}
            </div>
            {!signedIn ? (
              <p className="text-start text-[14px] text-graytext">
                برای ثبت آدرس و پرداخت وارد شوید.{" "}
                <a href={LOGIN} className="font-bold text-linkblue">
                  ورود
                </a>
              </p>
            ) : null}
            {signedIn ? (
              <>
                {list.length === 0 ? (
                  <p className="text-start text-[14px] text-graytext">هنوز آدرسی ثبت نشده است.</p>
                ) : (
                  <EldSelect
                    options={list.map((row) => ({ value: row.id, label: addressLabel(row) }))}
                    value={selectedId || ""}
                    onChange={(next) => setSelectedId(Number(next) || 0)}
                    ariaLabel="انتخاب آدرس"
                    placeholder="آدرس را انتخاب کنید"
                    disabled={Boolean(busyKey)}
                  />
                )}
                {selected ? (
                  <div className="mt-4 space-y-1 text-start text-[14px] leading-[22px]">
                    <p className="font-bold">{selected.name}</p>
                    <p className="text-graytext" dir="auto">
                      {selected.cellphone}
                    </p>
                    <p>
                      {[selected.province_name, selected.city_name].filter(Boolean).join("، ")}
                    </p>
                    <p>{selected.address}</p>
                    {selected.postal_code ? (
                      <p className="text-graytext" dir="auto">
                        {selected.postal_code}
                      </p>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button type="button" disabled={Boolean(busyKey)} onClick={() => openEdit(selected)} className={GHOST_BTN}>
                        ویرایش
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(busyKey)}
                        onClick={() => void removeAddress(selected)}
                        className={GHOST_BTN}
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
          {message ? <p className="mt-4 text-start text-[14px] text-red-600">{message}</p> : null}
          <button
            type="button"
            onClick={() => openPhysicalCartModal()}
            className="mt-4 inline-flex text-[14px] font-bold text-linkblue"
          >
            {FA.backToCart}
          </button>
        </section>

        <form
          className={CARD}
          onSubmit={(event) => {
            event.preventDefault();
            void pay();
          }}
        >
          <div className="mb-3 flex flex-col gap-2">
            <span className="block text-sm font-bold text-nav">{FA.coupon}</span>
            {preview?.coupon?.code ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-cardborder bg-page px-3 py-2.5">
                <p className="min-w-0 text-sm text-nav">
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
              </div>
            ) : (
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
                  className={FIELD}
                  {...hotjarSuppress}
                />
                <button type="button" disabled={Boolean(busyKey)} onClick={() => void applyCoupon()} className={`${BRAND_BTN} shrink-0`}>
                  {FA.couponApply}
                </button>
              </div>
            )}
            {couponError ? <p className="text-[14px] text-red-600">{couponError}</p> : null}
            {couponNotice ? <p className="text-[14px] text-graytext">{couponNotice}</p> : null}
          </div>

          {preview ? (
            <dl className="mb-5 space-y-2 text-[14px]">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-graytext">جمع</dt>
                <dd className="font-bold">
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
              <div className="flex items-center justify-between gap-3 border-t border-cardborder pt-2">
                <dt className="font-bold">جمع پرداختی</dt>
                <dd className="text-[18px] font-bold">
                  <OfferPrice amount={preview.paying_amount} />
                </dd>
              </div>
            </dl>
          ) : null}

          <label className="flex items-start gap-3 text-[14px] leading-[22px]">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
              className="mt-1"
            />
            <span>شرایط خرید را خوانده‌ام و پرداخت را تأیید می‌کنم.</span>
          </label>
          <button
            type="submit"
            disabled={Boolean(busyKey)}
            className="mt-5 block w-full rounded-lg bg-darkbtn py-3 text-[16px] font-bold text-white disabled:opacity-60"
          >
            پرداخت امن
          </button>
        </form>
      </main>

      {formOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
          aria-labelledby="physical-address-modal-title"
        >
          <form
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-5 text-[14px] leading-[22px]"
            onSubmit={(event) => void saveAddress(event)}
          >
            <h2 id="physical-address-modal-title" className="text-[18px] font-bold">
              {editingId ? "ویرایش آدرس" : "آدرس جدید"}
            </h2>
            <div className="mt-4 flex flex-col gap-3">
              <Label htmlFor="physical-address-name">
                <span className="mb-1 block font-bold text-nav">نام</span>
                <input
                  id="physical-address-name"
                  required
                  disabled={Boolean(busyKey)}
                  value={form.name}
                  onChange={(event) => setField("name", event.target.value)}
                  className={FIELD}
                  {...hotjarSuppress}
                />
              </Label>
              <Label htmlFor="physical-address-phone">
                <span className="mb-1 block font-bold text-nav">موبایل</span>
                <input
                  id="physical-address-phone"
                  required
                  dir="auto"
                  disabled={Boolean(busyKey)}
                  value={form.cellphone}
                  onChange={(event) => setField("cellphone", event.target.value)}
                  className={FIELD}
                  {...hotjarSuppress}
                />
              </Label>
              {useSelect ? (
                <>
                  <div>
                    <span className="mb-1 block text-start text-sm font-bold text-nav">استان</span>
                    <EldSelect
                      options={provinceOptions.map((row) => ({ value: row.id, label: row.name }))}
                      value={form.province_id || ""}
                      onChange={(next) => {
                        const id = Number(next) || 0;
                        const name = provinceOptions.find((row) => row.id === id)?.name || "";
                        setForm((current) => ({
                          ...current,
                          province_id: id,
                          province: name,
                          city_id: 0,
                          city: "",
                        }));
                        setMessage("");
                      }}
                      ariaLabel="استان"
                      placeholder="انتخاب کن"
                      disabled={Boolean(busyKey)}
                    />
                  </div>
                  <div>
                    <span className="mb-1 block text-start text-sm font-bold text-nav">شهر</span>
                    <EldSelect
                      options={cities.map((row) => ({ value: Number(row.id), label: String(row.name || "") }))}
                      value={form.city_id || ""}
                      onChange={(next) => {
                        const id = Number(next) || 0;
                        const name = cities.find((row) => Number(row.id) === id)?.name || "";
                        setForm((current) => ({
                          ...current,
                          city_id: id,
                          city: name,
                        }));
                        setMessage("");
                      }}
                      ariaLabel="شهر"
                      placeholder="انتخاب کن"
                      disabled={Boolean(busyKey) || !form.province_id}
                    />
                  </div>
                </>
              ) : (
                <>
                  <Label htmlFor="physical-address-province-text">
                    <span className="mb-1 block font-bold text-nav">استان</span>
                    <input
                      id="physical-address-province-text"
                      required
                      disabled={Boolean(busyKey)}
                      value={form.province}
                      onChange={(event) => setField("province", event.target.value)}
                      className={FIELD}
                    />
                  </Label>
                  <Label htmlFor="physical-address-city-text">
                    <span className="mb-1 block font-bold text-nav">شهر</span>
                    <input
                      id="physical-address-city-text"
                      required
                      disabled={Boolean(busyKey)}
                      value={form.city}
                      onChange={(event) => setField("city", event.target.value)}
                      className={FIELD}
                    />
                  </Label>
                </>
              )}
              <Label htmlFor="physical-address-street">
                <span className="mb-1 block font-bold text-nav">آدرس</span>
                <textarea
                  id="physical-address-street"
                  required
                  disabled={Boolean(busyKey)}
                  value={form.address}
                  onChange={(event) => setField("address", event.target.value)}
                  className={AREA}
                  {...hotjarSuppress}
                />
              </Label>
              <Label htmlFor="physical-address-postal">
                <span className="mb-1 block font-bold text-nav">کدپستی</span>
                <input
                  id="physical-address-postal"
                  required
                  dir="auto"
                  disabled={Boolean(busyKey)}
                  value={form.postal_code}
                  onChange={(event) => setField("postal_code", event.target.value)}
                  className={FIELD}
                  {...hotjarSuppress}
                />
              </Label>
            </div>
            {message ? <p className="mt-3 text-start text-[14px] text-red-600">{message}</p> : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="submit" disabled={Boolean(busyKey)} className={BRAND_BTN}>
                ذخیره آدرس
              </button>
              <button type="button" disabled={Boolean(busyKey)} onClick={closeForm} className={GHOST_BTN}>
                انصراف
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </>
  );
}
