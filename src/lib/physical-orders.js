import { FA } from "../components/eldorado/data/faCopy";
import { toFaDigits } from "./fa-digits";

export function physicalOrderHref(id) {
  return `/dashboard/orders/physical/${encodeURIComponent(String(id || "").trim())}`;
}

export function isPhysicalPaymentPaid(order) {
  return Number(order?.payment_status) === 1;
}

export function physicalPaymentStatusLabel(order) {
  return isPhysicalPaymentPaid(order) ? "پرداخت موفق" : "پرداخت ناموفق";
}

export function physicalOrderStatusLabel(order) {
  const status = Number(order?.order_status);
  const paid = isPhysicalPaymentPaid(order);
  if (status === 1 || (status === 0 && paid)) return "پرداخت‌شده / آماده‌سازی";
  if (status === 2) return "ارسال‌شده";
  if (status === 3) return "تحویل‌شده";
  if (status === 4) return "لغو شده";
  if (status === 5) return "منقضی";
  return "پرداخت‌نشده";
}

export function physicalOrderCardStatus(order) {
  const status = Number(order?.order_status);
  if (status === 2) return "processing";
  if (status === 3) return "delivered";
  if (status === 4) return "cancelled";
  if (status === 5) return "expired";
  if (status === 1 || isPhysicalPaymentPaid(order)) return "awaiting_delivery";
  return "awaiting_payment";
}

export function physicalOrderItemsSubtotal(order) {
  const items = Array.isArray(order?.items) ? order.items.filter(Boolean) : [];
  return items.reduce((sum, item) => {
    const subtotal = Number(item?.subtotal);
    if (Number.isFinite(subtotal) && subtotal > 0) return sum + subtotal;
    return sum + (Number(item?.price) || 0) * (Number(item?.quantity) || 0);
  }, 0);
}

export function physicalOrderItemTitle(item) {
  const name = [item?.product_name, item?.variation_value].map((part) => String(part || "").trim()).filter(Boolean).join(" - ");
  if (name) return name;
  return item?.name || item?.title || "محصول فیزیکی";
}

export function physicalOrderList(payload) {
  if (Array.isArray(payload?.orders)) return payload.orders.filter(Boolean);
  if (Array.isArray(payload)) return payload.filter(Boolean);
  return [];
}

export function physicalOrderCardModel(order) {
  const id = Number(order?.id) || 0;
  const items = Array.isArray(order?.items) ? order.items.filter(Boolean) : [];
  const firstTitle = items.length > 0 ? physicalOrderItemTitle(items[0]) : "";
  return {
    order_no: String(id),
    listing: {
      title: firstTitle || FA.physicalProducts,
      game_name: items.length > 1 ? `${toFaDigits(items.length)} قلم` : firstTitle,
    },
    buyer_paid_amount: Number(order?.paying_amount) || 0,
    status: physicalOrderCardStatus(order),
    statusLabelFa: physicalOrderStatusLabel(order),
    created_at: order?.created_at || "",
  };
}
