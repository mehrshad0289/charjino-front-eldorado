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
  return Number(order?.order_status) === 1 ? "پرداخت شده" : "ثبت شده";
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
  const paid = isPhysicalPaymentPaid(order);
  const firstTitle = items.length > 0 ? physicalOrderItemTitle(items[0]) : "";
  return {
    order_no: String(id),
    listing: {
      title: firstTitle || FA.physicalProducts,
      game_name: items.length > 1 ? `${toFaDigits(items.length)} قلم` : firstTitle,
    },
    buyer_paid_amount: Number(order?.paying_amount) || 0,
    status: paid ? "completed" : "awaiting_payment",
    statusLabelFa: physicalPaymentStatusLabel(order),
  };
}
