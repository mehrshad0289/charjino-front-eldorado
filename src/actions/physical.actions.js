"use server";

import { revalidatePath } from "next/cache";
import { ApiError, serverFetch } from "@/lib/server-fetcher";
import { ensureAccessToken } from "@/lib/ensure-access-token";
import { apiPaths } from "@/lib/api-paths";
import { encodePhysicalSlug } from "@/lib/physical-path";

function toActionMessage(error) {
  if (error instanceof ApiError && error.message) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "درخواست انجام نشد";
}

function bearerHeaders(accessToken) {
  return accessToken ? { Authorization: `Bearer ${accessToken}` } : {};
}

function fromAuthError(error, message) {
  if (error instanceof ApiError && error.statusCode === 401) {
    return { ok: false, unauthorized: true, message };
  }
  return { ok: false, message: toActionMessage(error), errorCode: error instanceof ApiError ? error.errorCode : undefined };
}

function revalidatePhysical(slug) {
  revalidatePath("/physical/cart");
  revalidatePath("/physical/checkout");
  revalidatePath("/dashboard/orders/physical");
  revalidatePath("/dashboard/wishlist/physical");
  const encoded = encodePhysicalSlug(slug);
  if (encoded) revalidatePath(`/physical/p/${encoded}`);
}

export async function loadPhysicalCart() {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای دیدن سبد وارد شوید", data: null };
  try {
    const data = await serverFetch(apiPaths.physicalCart, {
      headers: bearerHeaders(accessToken),
    });
    return { ok: true, data };
  } catch (error) {
    return fromAuthError(error, "برای دیدن سبد وارد شوید");
  }
}

export async function addPhysicalCart({ productId, variationId, quantity }) {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای افزودن به سبد وارد شوید" };
  try {
    const data = await serverFetch(apiPaths.physicalCart, {
      method: "POST",
      headers: bearerHeaders(accessToken),
      body: JSON.stringify({
        product_id: Number(productId),
        qtybutton: Number(quantity || 1),
        variation_id: Number(variationId),
      }),
    });
    revalidatePhysical();
    return { ok: true, data, message: data?.message || "محصول مورد نظر به سبد خرید شما اضافه شد" };
  } catch (error) {
    return fromAuthError(error, "برای افزودن به سبد وارد شوید");
  }
}

export async function updatePhysicalCartQuantity(rowId, quantity) {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای ویرایش سبد وارد شوید" };
  try {
    const data = await serverFetch(apiPaths.physicalCart, {
      method: "PUT",
      headers: bearerHeaders(accessToken),
      body: JSON.stringify({ rowId: String(rowId), quantity: Number(quantity) }),
    });
    revalidatePhysical();
    return { ok: true, data };
  } catch (error) {
    return fromAuthError(error, "برای ویرایش سبد وارد شوید");
  }
}

export async function removePhysicalCartRow(rowId) {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای حذف از سبد وارد شوید" };
  try {
    const data = await serverFetch(apiPaths.physicalCartRow(rowId), {
      method: "DELETE",
      headers: bearerHeaders(accessToken),
    });
    revalidatePhysical();
    return { ok: true, data };
  } catch (error) {
    return fromAuthError(error, "برای حذف از سبد وارد شوید");
  }
}

export async function clearPhysicalCart() {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای خالی کردن سبد وارد شوید" };
  try {
    const data = await serverFetch(apiPaths.physicalCart, {
      method: "DELETE",
      headers: bearerHeaders(accessToken),
    });
    revalidatePhysical();
    return { ok: true, data };
  } catch (error) {
    return fromAuthError(error, "برای خالی کردن سبد وارد شوید");
  }
}

function serializePreview(payload) {
  if (!payload || typeof payload !== "object") return null;
  const coupon = payload.coupon && typeof payload.coupon === "object" ? payload.coupon : null;
  return {
    subtotal: Number(payload.subtotal) || 0,
    tax: Number(payload.tax) || 0,
    delivery_amount: Number(payload.delivery_amount) || 0,
    discount_amount: Number(payload.discount_amount) || 0,
    paying_amount: Number(payload.paying_amount ?? payload.total) || 0,
    coupon: coupon?.code
      ? {
          code: String(coupon.code),
          discount_amount: Number(coupon.discount_amount) || Number(payload.discount_amount) || 0,
        }
      : null,
  };
}

export async function loadPhysicalCheckoutPreview() {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای تسویه وارد شوید", data: null };
  try {
    const data = await serverFetch(apiPaths.physicalCartCheckout, {
      headers: bearerHeaders(accessToken),
    });
    return { ok: true, data: serializePreview(data), cart: data };
  } catch (error) {
    return fromAuthError(error, "برای تسویه وارد شوید");
  }
}

export async function syncPhysicalLocalCart(items, couponCode = "") {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای تسویه وارد شوید" };
  const rows = Array.isArray(items) ? items.filter((row) => Number(row?.productId) > 0 && Number(row?.variationId) > 0) : [];
  try {
    await serverFetch(apiPaths.physicalCart, {
      method: "DELETE",
      headers: bearerHeaders(accessToken),
    });
    for (const row of rows) {
      await serverFetch(apiPaths.physicalCart, {
        method: "POST",
        headers: bearerHeaders(accessToken),
        body: JSON.stringify({
          product_id: Number(row.productId),
          qtybutton: Math.max(1, Number(row.quantity) || 1),
          variation_id: Number(row.variationId),
        }),
      });
    }
    const code = String(couponCode || "").trim();
    if (code && rows.length > 0) {
      try {
        await serverFetch(apiPaths.physicalCartCoupon, {
          method: "POST",
          headers: bearerHeaders(accessToken),
          body: JSON.stringify({ code }),
        });
      } catch {
        // Keep the synced cart even if the saved coupon is no longer valid.
      }
    }
    if (rows.length === 0) {
      revalidatePhysical();
      return { ok: true, data: null, cart: { cart: [] } };
    }
    const preview = await serverFetch(apiPaths.physicalCartCheckout, {
      headers: bearerHeaders(accessToken),
    });
    revalidatePhysical();
    return { ok: true, data: serializePreview(preview), cart: preview };
  } catch (error) {
    return fromAuthError(error, "برای تسویه وارد شوید");
  }
}

export async function applyPhysicalCoupon(code) {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای کد تخفیف وارد شوید" };
  try {
    const data = await serverFetch(apiPaths.physicalCartCoupon, {
      method: "POST",
      headers: bearerHeaders(accessToken),
      body: JSON.stringify({ code: String(code || "").trim() }),
    });
    revalidatePhysical();
    return { ok: true, data };
  } catch (error) {
    return fromAuthError(error, "برای کد تخفیف وارد شوید");
  }
}

function addressWriteBody(fields) {
  const provinceId = Number(fields?.province_id) || 0;
  const cityId = Number(fields?.city_id) || 0;
  return {
    name: String(fields?.name || "").trim(),
    cellphone: String(fields?.cellphone || "").trim(),
    province_id: provinceId,
    city_id: cityId,
    address: String(fields?.address || "").trim(),
    postal_code: String(fields?.postal_code || "").trim(),
  };
}

function listFrom(payload, key) {
  if (Array.isArray(payload)) return payload.filter(Boolean);
  if (payload && typeof payload === "object" && Array.isArray(payload[key])) {
    return payload[key].filter(Boolean);
  }
  return [];
}

export async function createPhysicalAddress(fields) {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای ثبت آدرس وارد شوید" };
  try {
    const data = await serverFetch(apiPaths.physicalAddresses, {
      method: "POST",
      headers: bearerHeaders(accessToken),
      body: JSON.stringify(addressWriteBody(fields)),
    });
    revalidatePhysical();
    return { ok: true, data };
  } catch (error) {
    return fromAuthError(error, "برای ثبت آدرس وارد شوید");
  }
}

export async function updatePhysicalAddress(addressId, fields) {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای ویرایش آدرس وارد شوید" };
  try {
    const data = await serverFetch(apiPaths.physicalAddress(addressId), {
      method: "PUT",
      headers: bearerHeaders(accessToken),
      body: JSON.stringify(addressWriteBody(fields)),
    });
    revalidatePhysical();
    return { ok: true, data };
  } catch (error) {
    return fromAuthError(error, "برای ویرایش آدرس وارد شوید");
  }
}

export async function deletePhysicalAddress(addressId) {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای حذف آدرس وارد شوید" };
  try {
    const data = await serverFetch(apiPaths.physicalAddress(addressId), {
      method: "DELETE",
      headers: bearerHeaders(accessToken),
    });
    revalidatePhysical();
    return { ok: true, data };
  } catch (error) {
    return fromAuthError(error, "برای حذف آدرس وارد شوید");
  }
}

export async function loadPhysicalProvinces() {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای استان وارد شوید" };
  try {
    const data = await serverFetch(apiPaths.physicalProvinces, {
      headers: bearerHeaders(accessToken),
    });
    return { ok: true, data: listFrom(data, "provinces") };
  } catch (error) {
    return fromAuthError(error, "برای استان وارد شوید");
  }
}

export async function loadPhysicalCities(provinceId) {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای شهر وارد شوید" };
  const id = Number(provinceId);
  if (!id) return { ok: true, data: [] };
  try {
    const data = await serverFetch(apiPaths.physicalProvinceCities(id), {
      headers: bearerHeaders(accessToken),
    });
    return { ok: true, data: listFrom(data, "cities") };
  } catch (error) {
    return fromAuthError(error, "برای شهر وارد شوید");
  }
}

export async function placePhysicalCheckout(fields) {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای ثبت سفارش وارد شوید" };
  const addressId = Number(fields?.address_id);
  const body =
    addressId > 0
      ? { address_id: addressId }
      : {
          name: String(fields?.name || "").trim(),
          cellphone: String(fields?.cellphone || "").trim(),
          province: String(fields?.province || "").trim(),
          city: String(fields?.city || "").trim(),
          address: String(fields?.address || "").trim(),
          postal_code: String(fields?.postal_code || "").trim(),
        };
  try {
    const data = await serverFetch(apiPaths.physicalCheckout, {
      method: "POST",
      headers: bearerHeaders(accessToken),
      body: JSON.stringify(body),
    });
    revalidatePhysical();
    return { ok: true, data };
  } catch (error) {
    return fromAuthError(error, "برای ثبت سفارش وارد شوید");
  }
}

export async function addPhysicalWishlist(slug) {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای علاقه‌مندی وارد شوید" };
  const key = String(slug || "").trim();
  if (!key) return { ok: false, message: "محصول پیدا نشد." };
  try {
    const data = await serverFetch(apiPaths.physicalWishlistItem(key), {
      method: "POST",
      headers: bearerHeaders(accessToken),
    });
    revalidatePhysical(key);
    return { ok: true, wished: true, message: data?.message || "به علاقه‌مندی‌ها اضافه شد." };
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 400) {
      revalidatePhysical(key);
      return { ok: true, wished: true, message: error.message };
    }
    return fromAuthError(error, "برای علاقه‌مندی وارد شوید");
  }
}

export async function removePhysicalWishlist(slug) {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای علاقه‌مندی وارد شوید" };
  const key = String(slug || "").trim();
  if (!key) return { ok: false, message: "محصول پیدا نشد." };
  try {
    const data = await serverFetch(apiPaths.physicalWishlistItem(key), {
      method: "DELETE",
      headers: bearerHeaders(accessToken),
    });
    revalidatePhysical(key);
    return { ok: true, wished: false, message: data?.message || "از علاقه‌مندی‌ها حذف شد." };
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) {
      revalidatePhysical(key);
      return { ok: true, wished: false };
    }
    return fromAuthError(error, "برای علاقه‌مندی وارد شوید");
  }
}

export async function postPhysicalProductComment(slug, { text, rate }) {
  const accessToken = await ensureAccessToken();
  if (!accessToken) return { ok: false, unauthorized: true, message: "برای ثبت نظر وارد شوید" };
  const key = String(slug || "").trim();
  if (!key) return { ok: false, message: "محصول پیدا نشد." };
  try {
    const data = await serverFetch(apiPaths.physicalProductComments(key), {
      method: "POST",
      headers: bearerHeaders(accessToken),
      body: JSON.stringify({
        text: String(text || "").trim(),
        rate: Number(rate),
      }),
    });
    revalidatePhysical(key);
    return {
      ok: true,
      message: data?.message || "نظر ثبت شد. بعد از تأیید دیده می‌شود.",
    };
  } catch (error) {
    return fromAuthError(error, "برای ثبت نظر وارد شوید");
  }
}
