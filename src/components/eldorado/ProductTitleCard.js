import { PRODUCT } from "./data/productData";
import ProductListingMedia from "./ProductListingMedia";

function mediaItemsFromProduct({ images = [], videos = [], video = "" } = {}) {
  const photos = (Array.isArray(images) ? images : [])
    .map((image) => ({ type: "image", url: image?.url, alt: image?.alt || "" }))
    .filter((item) => item.url);
  const clips = (Array.isArray(videos) ? videos : [])
    .map((clip) => ({ type: "video", url: clip?.url, alt: clip?.alt || "", mime: clip?.mime || "" }))
    .filter((item) => item.url);
  if (!clips.length && video) clips.push({ type: "video", url: video, alt: "", mime: "" });
  return [...photos, ...clips];
}

/* Product title card + screenshot strip.
   Desktop (capture): white rounded card — 24px title row with hairline
   border-b, then a horizontally scrollable strip of 255px rounded images
   (capture ships one image).
   Mobile (live @390): the image is full-bleed first, then the white section
   carries the 24px title; the offer chip / price / rows continue below via
   ProductOfferCard.
   Click opens Eldorado lightbox (live offer carousel): dark overlay, counter,
   close, contain image / video player. */

export default function ProductTitleCard({ product }) {
  const item = product || PRODUCT;
  const title = item.title || (!product ? PRODUCT.title : "");
  const images =
    Array.isArray(item.images) && item.images.length
      ? item.images
      : [{ url: item.image || item.thumbnail || (!product ? PRODUCT.image : ""), alt: title }].filter((row) => row.url);
  const items = mediaItemsFromProduct({
    images,
    videos: item.videos,
    video: item.video,
  });
  return (
    <>
      <div className="lg:hidden">
        <ProductListingMedia variant="mobile" title={title} items={items} />
        <div className="bg-white px-4 pb-4 pt-3">
          <h1 className="text-[24px] font-bold leading-[29px]">{title}</h1>
        </div>
      </div>

      <div className="hidden overflow-hidden rounded-lg bg-white shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px,rgba(9,9,11,0.02)_0px_12px_8px_0px] lg:block">
        <div className="border-b-[0.8px] border-cardborder p-6">
          <h1 className="text-[24px] font-bold leading-[29px]">{title}</h1>
        </div>
        <div className="p-[17px]">
          <ProductListingMedia variant="desktop" title={title} items={items} />
        </div>
      </div>
    </>
  );
}
