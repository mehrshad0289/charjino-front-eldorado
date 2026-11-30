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

export function physicalOrderList(payload) {
  if (Array.isArray(payload?.orders)) return payload.orders.filter(Boolean);
  if (Array.isArray(payload)) return payload.filter(Boolean);
  return [];
}

export function physicalOrderCardModel(order) {
  const id = Number(order?.id) || 0;
  const items = Array.isArray(order?.items) ? order.items.filter(Boolean) : [];
  const paid = isPhysicalPaymentPaid(order);
  return {
    order_no: String(id),
    listing: {
      title: FA.physicalProducts,
      game_name: items.length > 0 ? `${toFaDigits(items.length)} قلم` : "",
    },
    buyer_paid_amount: Number(order?.paying_amount) || 0,
    status: paid ? "completed" : "awaiting_payment",
    statusLabelFa: physicalPaymentStatusLabel(order),
  };
}
