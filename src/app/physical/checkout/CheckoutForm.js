"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import OfferPrice from "../../../components/eldorado/OfferPrice";
import { FA } from "../../../components/eldorado/data/faCopy";
import { toFaDigits } from "../../../lib/fa-digits";
import { hotjarSuppress } from "@/lib/hotjar";
import { commerceItem, trackBeginCheckout } from "../../../lib/ga-events";
import {
  createPhysicalAddress,
  deletePhysicalAddress,
  loadPhysicalCities,
  placePhysicalCheckout,
  updatePhysicalAddress,
} from "../../../actions/physical.actions";

const LOGIN = "/login?next=/physical/checkout";
const CARD =
  "rounded-lg bg-white p-[14px] text-[14px] leading-[21px] shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px,rgba(9,9,11,0.02)_0px_12px_8px_0px]";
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

export default function CheckoutForm({ rows, preview, addresses, provinces }) {
  const router = useRouter();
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
  const [formOpen, setFormOpen] = useState(initialList.length === 0);
  const [form, setForm] = useState(EMPTY_FORM);
  const [cities, setCities] = useState([]);
  const [busyKey, setBusyKey] = useState("");
  const [message, setMessage] = useState("");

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
    if (!saved) {
      router.refresh();
      return;
    }
    setList((current) => {
      const without = current.filter((row) => row.id !== saved.id);
      return [saved, ...without];
    });
    setSelectedId(saved.id);
    setEditingId(0);
    setFormOpen(false);
    setForm(EMPTY_FORM);
    router.refresh();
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
    if (editingId === row.id) {
      setEditingId(0);
      setFormOpen(next.length === 0);
      setForm(EMPTY_FORM);
    }
    router.refresh();
  }

  async function pay() {
    if (busyKey) return;
    if (!selectedId) {
      setMessage("انتخاب آدرس تحویل سفارش الزامی می باشد");
      return;
    }
    setBusyKey("pay");
    const result = await placePhysicalCheckout({ address_id: selectedId });
    if (!afterAuth(result)) {
      setBusyKey("");
      router.refresh();
      return;
    }
    if (goRedirect(result.data?.redirectUrl)) return;
    setBusyKey("");
    setMessage(result.data?.message || "درخواست انجام نشد");
  }

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
      <div className="flex min-w-0 flex-col gap-4">
        <ul className="flex flex-col gap-3">
          {items.map((row) => (
            <li key={row.id} className={CARD}>
              <a href={row.href} className="block truncate text-start text-[16px] font-bold leading-6">
                {row.name}
              </a>
              {row.variation ? <p className="mt-1 text-start text-graytext">{row.variation}</p> : null}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm text-nav">تعداد {toFaDigits(row.quantity)}</span>
                <OfferPrice amount={row.price} className="text-[14px] font-bold" />
              </div>
            </li>
          ))}
        </ul>

        <section className={CARD}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-start text-[16px] font-bold">دفترچه آدرس</h2>
            <button type="button" disabled={Boolean(busyKey)} onClick={openCreate} className={GHOST_BTN}>
              آدرس جدید
            </button>
          </div>
          {list.length === 0 ? (
            <p className="text-start text-graytext">آدرسی ذخیره نشده است.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {list.map((row) => {
                const selected = selectedId === row.id;
                const place = [row.province_name, row.city_name].filter(Boolean).join("، ");
                return (
                  <li key={row.id}>
                    <article
                      className={`rounded-lg border-2 p-3 ${selected ? "border-brand bg-white" : "border-cardborder"}`}
                    >
                      <label className="flex cursor-pointer items-start gap-3 text-start">
                        <input
                          type="radio"
                          name="checkout-address"
                          checked={selected}
                          disabled={Boolean(busyKey)}
                          onChange={() => setSelectedId(row.id)}
                          className="mt-1"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block font-bold">{row.name}</span>
                          <span className="mt-1 block text-graytext" dir="auto">
                            {row.cellphone}
                          </span>
                          {place ? <span className="mt-1 block text-graytext">{place}</span> : null}
                          <span className="mt-1 block">{row.address}</span>
                          {row.postal_code ? (
                            <span className="mt-1 block text-graytext" dir="auto">
                              {row.postal_code}
                            </span>
                          ) : null}
                        </span>
                      </label>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button type="button" disabled={Boolean(busyKey)} onClick={() => openEdit(row)} className={GHOST_BTN}>
                          ویرایش
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(busyKey)}
                          onClick={() => void removeAddress(row)}
                          className={GHOST_BTN}
                        >
                          حذف
                        </button>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {formOpen ? (
          <form className={`${CARD} flex flex-col gap-3`} onSubmit={(event) => void saveAddress(event)}>
            <h3 className="text-start text-[16px] font-bold">{editingId ? "ویرایش آدرس" : "آدرس جدید"}</h3>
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
                <Label htmlFor="physical-address-province">
                  <span className="mb-1 block font-bold text-nav">استان</span>
                  <select
                    id="physical-address-province"
                    required
                    disabled={Boolean(busyKey)}
                    value={form.province_id || ""}
                    onChange={(event) => {
                      const id = Number(event.target.value) || 0;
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
                    className={FIELD}
                  >
                    <option value="">انتخاب کن</option>
                    {provinceOptions.map((row) => (
                      <option key={row.id} value={row.id}>
                        {row.name}
                      </option>
                    ))}
                  </select>
                </Label>
                <Label htmlFor="physical-address-city">
                  <span className="mb-1 block font-bold text-nav">شهر</span>
                  <select
                    id="physical-address-city"
                    required
                    disabled={Boolean(busyKey) || !form.province_id}
                    value={form.city_id || ""}
                    onChange={(event) => {
                      const id = Number(event.target.value) || 0;
                      const name = cities.find((row) => Number(row.id) === id)?.name || "";
                      setForm((current) => ({
                        ...current,
                        city_id: id,
                        city: name,
                      }));
                      setMessage("");
                    }}
                    className={FIELD}
                  >
                    <option value="">انتخاب کن</option>
                    {cities.map((row) => (
                      <option key={row.id} value={row.id}>
                        {row.name}
                      </option>
                    ))}
                  </select>
                </Label>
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
            <div className="flex flex-wrap gap-2">
              <button type="submit" disabled={Boolean(busyKey)} className={BRAND_BTN}>
                ذخیره آدرس
              </button>
              {list.length > 0 ? (
                <button
                  type="button"
                  disabled={Boolean(busyKey)}
                  onClick={() => {
                    setFormOpen(false);
                    setEditingId(0);
                    setForm(EMPTY_FORM);
                    setMessage("");
                  }}
                  className={GHOST_BTN}
                >
                  انصراف
                </button>
              ) : null}
            </div>
          </form>
        ) : null}

        {message ? <p className="text-start text-[14px] text-red-600">{message}</p> : null}
      </div>

      <aside className={`flex flex-col gap-4 lg:sticky lg:top-[var(--shop-header-h)] ${CARD}`}>
        {preview ? (
          <dl className="space-y-2 text-[14px]">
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
        <a href="/physical/cart" className={GHOST_BTN}>
          سبد خرید
        </a>
        <button type="button" disabled={Boolean(busyKey) || !selectedId} onClick={() => void pay()} className={BRAND_BTN}>
          پرداخت
        </button>
      </aside>
    </div>
  );
}
