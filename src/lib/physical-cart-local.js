const KEY = "charjino-physical-cart";
export const PHYSICAL_CART_EVENT = "physical-cart-changed";
export const PHYSICAL_CART_OPEN_EVENT = "physical-cart-open";
export const PHYSICAL_CART_CLOSE_EVENT = "physical-cart-close";

function asNumber(value) {
  const next = Number(value);
  return Number.isFinite(next) ? next : 0;
}

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function physicalCartRowId(productId, variationId) {
  return `${asNumber(productId)}-${asNumber(variationId)}`;
}

function normalizeRow(row) {
  const productId = asNumber(row?.productId);
  const variationId = asNumber(row?.variationId);
  const quantity = Math.max(0, Math.floor(asNumber(row?.quantity)));
  if (productId < 1 || variationId < 1 || quantity < 1) return null;
  const maxQty = Math.max(quantity, Math.floor(asNumber(row?.maxQty)));
  return {
    id: physicalCartRowId(productId, variationId),
    productId,
    variationId,
    quantity: maxQty > 0 ? Math.min(quantity, maxQty) : quantity,
    maxQty,
    name: asString(row?.name),
    price: Math.max(0, asNumber(row?.price)),
    image: asString(row?.image),
    slug: asString(row?.slug),
    variation: asString(row?.variation),
  };
}

function emitChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PHYSICAL_CART_EVENT));
}

export function openPhysicalCartModal() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PHYSICAL_CART_OPEN_EVENT));
}

export function closePhysicalCartModal() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PHYSICAL_CART_CLOSE_EVENT));
}

function writeRows(rows) {
  if (typeof window === "undefined") return [];
  const next = rows.map(normalizeRow).filter(Boolean);
  window.localStorage.setItem(KEY, JSON.stringify(next));
  emitChange();
  return next;
}

export function readPhysicalLocalCart() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(normalizeRow).filter(Boolean) : [];
  } catch {
    return [];
  }
}

export function physicalLocalCartCount() {
  return readPhysicalLocalCart().reduce((sum, row) => sum + row.quantity, 0);
}

export function findPhysicalLocalCartRow(productId, variationId) {
  const id = physicalCartRowId(productId, variationId);
  return readPhysicalLocalCart().find((row) => row.id === id) || null;
}

export function replacePhysicalLocalCart(rows) {
  return writeRows(Array.isArray(rows) ? rows : []);
}

export function addPhysicalLocalCart(item) {
  const productId = asNumber(item?.productId);
  const variationId = asNumber(item?.variationId);
  const maxQty = Math.max(0, Math.floor(asNumber(item?.maxQty)));
  if (productId < 1 || variationId < 1) {
    return { ok: false, message: "شناسه تنوع محصول الزامی است" };
  }
  if (maxQty < 1) {
    return { ok: false, message: "این محصول در حال حاضر موجود نیست." };
  }
  const rows = readPhysicalLocalCart();
  const id = physicalCartRowId(productId, variationId);
  const index = rows.findIndex((row) => row.id === id);
  if (index >= 0) {
    const current = rows[index];
    if (current.quantity >= maxQty) {
      return { ok: false, message: "تعداد وارد شده بیشتر از موجودی محصول میباشد" };
    }
    rows[index] = normalizeRow({
      ...current,
      ...item,
      quantity: current.quantity + 1,
      maxQty,
    });
  } else {
    rows.push(
      normalizeRow({
        ...item,
        productId,
        variationId,
        quantity: 1,
        maxQty,
      }),
    );
  }
  writeRows(rows);
  return { ok: true, message: "محصول مورد نظر به سبد خرید شما اضافه شد" };
}

export function setPhysicalLocalCartQty(rowId, quantity) {
  const id = asString(rowId);
  const nextQty = Math.floor(asNumber(quantity));
  const rows = readPhysicalLocalCart();
  const index = rows.findIndex((row) => row.id === id);
  if (index < 0) return { ok: false, message: "محصول مورد نظر در سبد خرید یافت نشد" };
  if (nextQty < 1) {
    writeRows(rows.filter((row) => row.id !== id));
    return { ok: true, message: "محصول مورد نظر از سبد خرید پاک شد" };
  }
  const current = rows[index];
  if (current.maxQty > 0 && nextQty > current.maxQty) {
    return { ok: false, message: "تعداد وارد شده بیشتر از موجودی محصول میباشد" };
  }
  rows[index] = normalizeRow({ ...current, quantity: nextQty });
  writeRows(rows);
  return { ok: true, message: "سبد خرید شما ویرایش شد" };
}

export function removePhysicalLocalCartRow(rowId) {
  const id = asString(rowId);
  writeRows(readPhysicalLocalCart().filter((row) => row.id !== id));
  return { ok: true, message: "محصول مورد نظر از سبد خرید پاک شد" };
}

export function clearPhysicalLocalCart() {
  writeRows([]);
  writePhysicalLocalCoupon("");
  return { ok: true, message: "سبد خرید شما پاک شد" };
}

export function physicalLocalCartSubtotal() {
  return readPhysicalLocalCart().reduce((sum, row) => sum + row.price * row.quantity, 0);
}

const COUPON_KEY = "charjino-physical-coupon";

export function readPhysicalLocalCoupon() {
  if (typeof window === "undefined") return "";
  return asString(window.localStorage.getItem(COUPON_KEY));
}

export function writePhysicalLocalCoupon(code) {
  if (typeof window === "undefined") return;
  const next = asString(code);
  if (next) window.localStorage.setItem(COUPON_KEY, next);
  else window.localStorage.removeItem(COUPON_KEY);
}

export function mapServerPhysicalCartRows(payload) {
  const cart = payload?.cart;
  const rows = Array.isArray(cart) ? cart : cart && typeof cart === "object" ? Object.values(cart) : [];
  return rows
    .map((row) => {
      const model = row?.associatedModel && typeof row.associatedModel === "object" ? row.associatedModel : {};
      const attrs = row?.attributes && typeof row.attributes === "object" ? row.attributes : {};
      const parts = String(row?.id || "").split("-");
      const productId = asNumber(model.id) || asNumber(parts[0]);
      const variationId = asNumber(attrs.id) || asNumber(parts[1]);
      return normalizeRow({
        productId,
        variationId,
        quantity: row?.quantity,
        maxQty: attrs.quantity,
        name: row?.name || model.name,
        price: row?.price,
        image: model.primary_image,
        slug: model.slug,
        variation: attrs.value,
      });
    })
    .filter(Boolean);
}
