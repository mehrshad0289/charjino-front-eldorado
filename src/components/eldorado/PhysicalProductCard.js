import OfferPrice from "./OfferPrice";
import { formatTomanNumber } from "../../lib/price";
import { encodePhysicalSlug, physicalBestOffer } from "../../lib/physical-path";

export default function PhysicalProductCard({ product }) {
  const image = product?.primary_image || "";
  const category = product?.category?.name || "";
  const offer = physicalBestOffer(product);
  const slug = encodePhysicalSlug(product?.slug);
  if (!slug) return null;
  return (
    <a
      href={`/physical/p/${slug}`}
      className="block h-48 overflow-hidden rounded-lg bg-white text-[14px] leading-[21px] shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px,rgba(9,9,11,0.02)_0px_12px_8px_0px] transition-shadow hover:shadow-[rgba(9,9,11,0.10)_0px_4px_8px_0px,rgba(9,9,11,0.06)_0px_16px_16px_0px]"
    >
      <section className="flex h-full flex-col p-[14px]">
        <div className="mb-3 truncate text-[16px] font-bold leading-6">{product.name}</div>
        <div className="flex grow items-start justify-between gap-3">
          <p className="line-clamp-2 text-[14px] leading-5 text-graytext">{category}</p>
          {image ? (
            <img alt="" src={image} className="h-[58px] w-[58px] shrink-0 rounded-sm object-cover" loading="lazy" />
          ) : (
            <span className="h-[58px] w-[58px] shrink-0 rounded-sm bg-badgebg" />
          )}
        </div>
        <div className="flex items-baseline gap-2">
          <OfferPrice amount={offer.pay} />
          {offer.onSale ? <span className="text-[13px] text-graytext line-through">{formatTomanNumber(offer.base)}</span> : null}
        </div>
      </section>
    </a>
  );
}
