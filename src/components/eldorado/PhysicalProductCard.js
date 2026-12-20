import OfferPrice from "./OfferPrice";
import { formatTomanNumber } from "../../lib/price";
import { physicalBestOffer, physicalCardVariation, physicalMediaSrc, physicalProductHeading, physicalProductPath } from "../../lib/physical-path";

export default function PhysicalProductCard({ product }) {
  const image = physicalMediaSrc(product?.primary_image || "");
  const offer = physicalBestOffer(product);
  const variation = physicalCardVariation(product);
  const href = physicalProductPath(product?.slug, variation?.id);
  if (href === "/physical") return null;
  return (
    <a
      href={href}
      className="block w-full overflow-hidden rounded-lg bg-white shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px,rgba(9,9,11,0.02)_0px_12px_8px_0px] transition-shadow hover:shadow-[rgba(9,9,11,0.10)_0px_4px_8px_0px,rgba(9,9,11,0.06)_0px_16px_16px_0px]"
    >
      <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden bg-white p-4">
        {image ? (
          <img alt={product.name || ""} src={image} className="h-full w-full object-contain object-center" loading="lazy" />
        ) : (
          <span className="block h-full w-full bg-badgebg" />
        )}
      </div>
      <div className="flex flex-col gap-1 p-2 sm:p-4">
        <h2 className="line-clamp-2 min-h-8 text-start text-xs font-medium leading-4 sm:text-sm">{physicalProductHeading(product, variation) || product.name}</h2>
        <div className="flex items-baseline gap-2 py-1">
          <OfferPrice amount={offer.pay} />
          {offer.onSale ? <span className="text-[13px] text-graytext line-through">{formatTomanNumber(offer.base)}</span> : null}
        </div>
      </div>
    </a>
  );
}
