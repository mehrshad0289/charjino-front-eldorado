import OfferPrice from "./OfferPrice";
import PhysicalOrderReceipt from "./PhysicalOrderReceipt";
import { commerceItem } from "../../lib/ga-events";
import { GaPurchase } from "../seo/ga-commerce";
import { toFaDigits } from "../../lib/fa-digits";
import { physicalOrderHref, physicalOrderItemTitle, physicalOrderStatusLabel } from "../../lib/physical-orders";

const CARD =
  "rounded-lg bg-white p-[14px] text-[14px] leading-[21px] shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px,rgba(9,9,11,0.02)_0px_12px_8px_0px]";
const BRAND_BTN =
  "inline-flex min-h-[42px] items-center justify-center rounded-lg bg-brand px-5 text-[14px] font-bold text-ink";
const GHOST_BTN =
  "inline-flex min-h-[42px] items-center justify-center rounded-lg border-2 border-ink px-5 text-[14px] font-bold";

export default function PhysicalCheckoutResult({ order, error }) {
  const paid = Number(order?.payment_status) === 1;
  const items = Array.isArray(order?.items) ? order.items.filter(Boolean) : [];
  const title = order ? (paid ? "پرداخت موفق" : "پرداخت ناموفق") : "نتیجه پرداخت";

  return (
    <div className="mx-auto w-full max-w-[1208px] px-4 py-8 lg:px-6">
      <GaPurchase
        enabled={paid}
        transaction_id={order?.id}
        valueToman={order?.paying_amount}
        items={items.map((item) =>
          commerceItem({
            item_id: item.id || item.product_id || order.id,
            item_name: physicalOrderItemTitle(item),
            item_category: "physical",
            priceToman: item.subtotal ?? item.price,
            quantity: item.quantity,
          }),
        ).filter(Boolean)}
      />
      <h1 className="mb-6 text-start text-2xl font-bold">{title}</h1>
      <div className={CARD}>
        {error ? <p className="text-start text-nav">{error}</p> : null}
        {order ? (
          <dl className="space-y-3 text-start">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-graytext">شماره سفارش</dt>
              <dd className="font-bold">{toFaDigits(order.id)}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-graytext">وضعیت پرداخت</dt>
              <dd className="font-bold">{paid ? "موفق" : "ناموفق"}</dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-graytext">وضعیت ارسال</dt>
              <dd className="font-bold">{physicalOrderStatusLabel(order)}</dd>
            </div>
          </dl>
        ) : null}
        {items.length > 0 ? (
          <ul className="mt-4 space-y-2 border-t-[0.8px] border-cardborder pt-4 text-start">
            {items.map((item) => (
              <li key={String(item.id)} className="flex items-center justify-between gap-3">
                <span>
                  {physicalOrderItemTitle(item)}
                  {" · "}
                  تعداد {toFaDigits(Number(item.quantity) || 0)}
                </span>
                <OfferPrice amount={Number(item.subtotal ?? item.price) || 0} className="text-[14px] font-bold" />
              </li>
            ))}
          </ul>
        ) : null}
        {order ? <PhysicalOrderReceipt order={order} /> : null}
        <div className="mt-6 flex flex-wrap gap-3">
          {paid && order?.id ? (
            <a href={physicalOrderHref(order.id)} className={BRAND_BTN}>
              جزئیات سفارش
            </a>
          ) : null}
          <a href="/physical" className={paid && order?.id ? GHOST_BTN : BRAND_BTN}>
            کنسول بازی
          </a>
          <a href="/physical/cart" className={GHOST_BTN}>
            سبد خرید
          </a>
        </div>
      </div>
    </div>
  );
}
