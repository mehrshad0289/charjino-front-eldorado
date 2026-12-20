import OfferPrice from "./OfferPrice";
import { FA } from "./data/faCopy";
import { toFaDigits } from "../../lib/fa-digits";
import { physicalOrderItemTitle, physicalOrderStatusLabel, physicalPaymentStatusLabel } from "../../lib/physical-orders";

function addressLines(address) {
  if (!address || typeof address !== "object") return [];
  return [
    address.name,
    address.cellphone ? toFaDigits(address.cellphone) : "",
    [address.province_name, address.city_name].filter(Boolean).join("، "),
    address.address,
    address.postal_code ? toFaDigits(address.postal_code) : "",
  ].filter((line) => String(line || "").trim());
}

export default function PhysicalOrderPanel({ order }) {
  const items = Array.isArray(order?.items) ? order.items.filter(Boolean) : [];
  const couponAmount = Number(order?.coupon_amount) || 0;
  const lines = addressLines(order?.address);

  return (
    <section className="rounded-lg bg-white p-6 shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px]">
      <dl className="grid gap-4 text-start text-[14px] sm:grid-cols-2">
        <div>
          <dt className="text-graytext">شماره سفارش</dt>
          <dd className="mt-1 font-bold">{toFaDigits(order?.id)}</dd>
        </div>
        <div>
          <dt className="text-graytext">وضعیت پرداخت</dt>
          <dd className="mt-1 font-bold">{physicalPaymentStatusLabel(order)}</dd>
        </div>
        <div>
          <dt className="text-graytext">وضعیت سفارش</dt>
          <dd className="mt-1 font-bold">{physicalOrderStatusLabel(order)}</dd>
        </div>
        <div>
          <dt className="text-graytext">{FA.payable}</dt>
          <dd className="mt-1">
            <OfferPrice amount={Number(order?.paying_amount) || 0} />
          </dd>
        </div>
        {couponAmount > 0 ? (
          <div>
            <dt className="text-graytext">تخفیف</dt>
            <dd className="mt-1">
              <OfferPrice amount={couponAmount} className="text-[14px] font-bold" />
            </dd>
          </div>
        ) : null}
      </dl>

      {lines.length > 0 ? (
        <div className="mt-6 text-start">
          <h2 className="text-[14px] font-bold">آدرس</h2>
          <p className="mt-2 whitespace-pre-line text-[14px] leading-[22px] text-graytext">{lines.join("\n")}</p>
        </div>
      ) : null}

      {items.length > 0 ? (
        <div className="mt-6 text-start">
          <h2 className="text-[14px] font-bold">قلم‌ها</h2>
          <ul className="mt-2 space-y-2">
            {items.map((item) => (
              <li key={String(item.id)} className="flex items-center justify-between gap-3 text-[14px]">
                <span>
                  {physicalOrderItemTitle(item)}
                  {" · "}
                  تعداد {toFaDigits(Number(item.quantity) || 0)}
                </span>
                <OfferPrice amount={Number(item.subtotal ?? item.price) || 0} className="text-[14px] font-bold" />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
