import OfferPrice from "./OfferPrice";
import { FA } from "./data/faCopy";
import { formatTomanNumber } from "../../lib/price";
import { physicalOrderItemsSubtotal } from "../../lib/physical-orders";

export default function PhysicalOrderReceipt({ order }) {
  const couponAmount = Number(order?.coupon_amount) || 0;
  const taxAmount = Number(order?.tax) || 0;
  const deliveryAmount = Number(order?.delivery_amount) || 0;
  const itemsSubtotal = physicalOrderItemsSubtotal(order);
  const refId = String(order?.ref_id || "").trim();
  const paid = Number(order?.payment_status) === 1;

  return (
    <dl className="mt-6 space-y-3 text-start text-[14px]">
      <div className="flex items-center justify-between gap-3">
        <dt className="text-graytext">جمع اقلام</dt>
        <dd>
          <OfferPrice amount={itemsSubtotal} className="text-[14px] font-bold" />
        </dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-graytext">مالیات</dt>
        <dd>
          <OfferPrice amount={taxAmount} className="text-[14px] font-bold" />
        </dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-graytext">ارسال</dt>
        <dd className="font-bold">{deliveryAmount === 0 ? "ارسال رایگان" : `${formatTomanNumber(deliveryAmount)} تومان`}</dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-graytext">تخفیف</dt>
        <dd>
          <OfferPrice amount={couponAmount} className="text-[14px] font-bold" />
        </dd>
      </div>
      <div className="flex items-center justify-between gap-3">
        <dt className="text-graytext">{FA.payable}</dt>
        <dd>
          <OfferPrice amount={Number(order?.paying_amount) || 0} />
        </dd>
      </div>
      {paid && refId ? (
        <div className="flex items-center justify-between gap-3">
          <dt className="text-graytext">کد پیگیری پرداخت</dt>
          <dd className="font-bold">
            <span dir="auto">{refId}</span>
          </dd>
        </div>
      ) : null}
    </dl>
  );
}
