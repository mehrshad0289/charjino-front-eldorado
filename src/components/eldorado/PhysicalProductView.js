import ShopNoResults from "./ShopNoResults";
import { formatTomanNumber } from "../../lib/price";
import PhysicalAddToCart from "./PhysicalAddToCart";
import PhysicalWishlistButton from "./PhysicalWishlistButton";
import PhysicalCommentForm from "./PhysicalCommentForm";
import PhysicalProductCard from "./PhysicalProductCard";
import PhysicalProductGallery from "./PhysicalProductGallery";
import PhysicalProductAccordions from "./PhysicalProductAccordions";
import PhysicalStickyCart from "./PhysicalStickyCart";
import PhysicalShareButton from "./PhysicalShareButton";
import { FA } from "./data/faCopy";
import { toFaDigits } from "../../lib/fa-digits";
import {
  physicalCategoryPath,
  physicalMediaSrc,
  physicalProductHeading,
  physicalProductPath,
  stripPhysicalSeoPlaceholder,
  physicalVariationCards,
  variationPay,
} from "../../lib/physical-path";
import { commerceItem } from "../../lib/ga-events";
import { GaViewItem } from "../seo/ga-commerce";

function gallery(product, variation) {
  const rows = [];
  const push = (url, alt) => {
    const href = physicalMediaSrc(url);
    if (!href || rows.some((row) => row.url === href)) return;
    rows.push({ url: href, alt: alt || product?.name || "" });
  };
  if (variation?.primary_image) push(variation.primary_image, variation.value || product?.name);
  for (const image of Array.isArray(variation?.images) ? variation.images : []) {
    push(image?.image, variation?.value || product?.name);
  }
  if (rows.length > 0) return rows;
  if (product?.primary_image) push(product.primary_image, product.name);
  for (const image of Array.isArray(product?.images) ? product.images : []) {
    push(image?.image, product?.name);
  }
  return rows;
}

function attributeRows(product) {
  return (Array.isArray(product?.attributes) ? product.attributes : [])
    .filter((row) => row?.is_active !== false)
    .map((row) => ({
      label: String(row?.attribute?.name || "").trim(),
      value: String(row?.value || "").trim(),
    }))
    .filter((row) => row.label && row.value);
}

function commentDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("fa-IR");
}

function uniqueColors(variations) {
  const seen = new Set();
  const rows = [];
  for (const item of Array.isArray(variations) ? variations : []) {
    const color = String(item?.color || "").trim();
    if (!color || seen.has(color)) continue;
    seen.add(color);
    rows.push(item);
  }
  return rows;
}

function variationLabel(product) {
  const attrs = product?.category?.attributes;
  if (Array.isArray(attrs)) {
    const row = attrs.find((item) => Number(item?.is_variation) === 1 && item?.name);
    if (row?.name) return String(row.name);
  }
  return "گزینه";
}

function VariationButtons({ productSlug, variations, selectedId }) {
  return (
    <div className="grid grid-cols-4 gap-1 text-sm lg:gap-2">
      {variations.map((item) => {
        const selected = item.id === selectedId;
        const out = Number(item.quantity ?? 0) <= 0;
        return (
          <a
            key={item.id}
            href={physicalProductPath(productSlug, item.id)}
            aria-current={selected ? "true" : undefined}
            className={`relative min-h-[42px] min-w-0 overflow-hidden rounded-lg border p-1 text-center text-sm font-bold ${
              selected ? "border-ink bg-brand text-ink" : "border-cardborder text-nav hover:border-ink"
            } ${out ? "opacity-50" : ""}`}
          >
            <span className="block truncate py-1 lg:py-2">{item.value || item.product_name}</span>
          </a>
        );
      })}
    </div>
  );
}

function ColorDots({ productSlug, colors, selectedColor }) {
  if (!colors.length) return null;
  return (
    <div>
      <h3 className="my-2 text-sm font-semibold">رنگ</h3>
      <div className="grid grid-cols-7 gap-1 gap-y-4 lg:grid-cols-8">
        {colors.map((item) => {
          const selected = item.color === selectedColor;
          return (
            <a
              key={item.id}
              href={physicalProductPath(productSlug, item.id)}
              aria-current={selected ? "true" : undefined}
              className={`w-max shrink-0 rounded-full p-[2px] ${selected ? "border border-ink" : "border border-white hover:border-ink"}`}
            >
              <span className="block h-[28px] w-[28px] rounded-full" style={{ backgroundColor: item.color }} />
            </a>
          );
        })}
      </div>
    </div>
  );
}

function CommentsCard({ comments, slug, nextPath }) {
  const approved = Array.isArray(comments)
    ? comments.filter((row) => row?.approved !== false && row?.approved !== 0)
    : [];
  return (
    <div className="rounded-lg bg-white px-4 py-1 shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px,rgba(9,9,11,0.02)_0px_12px_8px_0px] lg:px-6">
      <h2 className="pb-4 pt-6 text-[18px] font-bold leading-[27px]">نظرها</h2>
      {approved.length ? (
        <ul className="space-y-4 pb-6 text-start">
          {approved.map((comment) => (
            <li key={comment.id} className="border-b-[0.8px] border-cardborder pb-4 last:border-b-0 last:pb-0">
              <div className="flex items-center justify-between gap-3 text-[14px]">
                {comment.user?.name ? <p className="font-bold">{comment.user.name}</p> : <span />}
                {commentDate(comment.created_at) ? (
                  <span className="text-graytext">{commentDate(comment.created_at)}</span>
                ) : null}
              </div>
              {comment.rate != null && comment.rate !== "" ? (
                <p className="mt-1 text-[13px] text-graytext">امتیاز {toFaDigits(comment.rate)}</p>
              ) : null}
              <p className="mt-2 whitespace-pre-wrap text-[16px] leading-[24px]">{comment.text}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="pb-4 text-start text-[14px] leading-[21px] text-graytext">نظر تأییدشده‌ای نیست.</p>
      )}
      <div className="pb-6">
        <PhysicalCommentForm slug={slug} nextPath={nextPath} />
      </div>
    </div>
  );
}

export default function PhysicalProductView({ product, selected, comments, related, productPath, wished = false }) {
  const categoryName = product?.category?.name || FA.physicalProducts;
  const categorySlug = product?.category?.slug || "";
  const heading = physicalProductHeading(product, selected) || product?.name;
  const title = String(product?.name || "").trim() || heading;
  const variations = (Array.isArray(product?.variations) ? product.variations : []).filter(
    (row) => row?.is_active !== false && row?.is_active !== 0,
  );
  const images = gallery(product, selected);
  const details = attributeRows(product);
  if (product?.brand?.name) details.unshift({ label: "برند", value: product.brand.name, dir: "auto" });
  const description = stripPhysicalSeoPlaceholder(String(product?.description || ""));
  const guide = String(product?.guide_description || "");
  const guideImage = physicalMediaSrc(product?.guide_image);
  const offer = variationPay(selected);
  const colors = uniqueColors(variations);
  const commentCount = Array.isArray(comments) ? comments.length : 0;
  const rating = Number(product?.average_rating) || 0;
  const cart = selected ? (
    <PhysicalAddToCart
      productId={product.id}
      variationId={selected.id}
      maxQty={selected.quantity}
      itemName={product?.name}
      priceToman={offer.pay}
      image={images[0]?.url || ""}
      slug={product?.slug || ""}
      variation={selected?.value || ""}
    />
  ) : null;

  const relatedCards = physicalVariationCards(related);
  const relatedGrid =
    relatedCards.length > 0 ? (
      <section className="flex flex-col">
        <div className="mb-4 flex w-full justify-start self-start lg:justify-center">
          <h2 className="text-[20px] font-semibold md:text-2xl">محصولات مرتبط</h2>
        </div>
        <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
          {relatedCards.map((card) => (
            <PhysicalProductCard key={card.key} product={card.product} variation={card.variation} />
          ))}
        </div>
      </section>
    ) : null;

  return (
    <>
      <GaViewItem
        item={commerceItem({
          item_id: selected?.id || product?.id,
          item_name: product?.name,
          item_category: "physical",
          priceToman: offer.pay,
        })}
      />
      <div className="mx-auto mt-4 h-full w-full max-w-[1536px] bg-white lg:mt-8 lg:px-4 xl:px-20">
        <div className="h-full lg:flex lg:flex-row">
          <div className="flex flex-col gap-4 bg-white lg:w-[35%] lg:ps-4">
            <div className="flex flex-col gap-3">
              <div className="flex w-full flex-col max-lg:mx-auto max-lg:max-w-[1208px] max-lg:px-4">
                <nav aria-label="Breadcrumb" className="flex flex-wrap items-center text-xs text-graytext">
                  <a href="/" className="hover:underline">خانه</a>
                  <span className="px-1">/</span>
                  <a href="/physical" className="hover:underline">{FA.physicalProducts}</a>
                  {categorySlug ? (
                    <>
                      <span className="px-1">/</span>
                      <a href={physicalCategoryPath(categorySlug)} className="hover:underline">{categoryName}</a>
                    </>
                  ) : null}
                </nav>
                <div className="mt-3 flex w-full items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-col gap-y-2 sm:gap-y-4">
                    <h1 className="pe-4 text-base font-normal lg:text-lg">{title}</h1>
                    {rating > 0 ? (
                      <p className="mt-1 text-sm text-graytext">امتیاز {toFaDigits(rating.toFixed(1))}</p>
                    ) : null}
                  </div>
                  <div className="shrink-0 text-end">
                    {offer.onSale ? (
                      <div className="flex flex-col items-end font-bold text-nowrap">
                        <p className="text-xs lg:text-base">
                          <span className="text-base lg:text-2xl">{formatTomanNumber(offer.pay)}</span> تومان
                        </p>
                        <del className="text-[10px] text-graytext lg:text-sm">
                          {formatTomanNumber(offer.base)} تومان
                        </del>
                      </div>
                    ) : (
                      <p className="text-xs font-bold text-nowrap lg:text-base">
                        <span className="text-base lg:text-2xl">{formatTomanNumber(offer.pay)}</span> تومان
                      </p>
                    )}
                  </div>
                </div>
              </div>

              <PhysicalProductGallery
                key={`m-${selected?.id || "none"}`}
                images={images}
                title={heading}
                variant="mobile"
              />

              <div className="max-lg:mx-auto max-lg:w-full max-lg:max-w-[1208px] max-lg:px-4">
                <div className="flex w-full items-center justify-between">
                  <p className="flex gap-1 text-sm font-normal text-graytext">
                    <span>({toFaDigits(commentCount)})</span>
                    دیدگاه
                  </p>
                  <div className="flex items-center gap-3">
                    <PhysicalShareButton path={productPath} title={heading} />
                    <PhysicalWishlistButton slug={product.slug} wished={wished} nextPath={productPath} />
                  </div>
                </div>
                <ColorDots productSlug={product.slug} colors={colors} selectedColor={selected?.color} />
                {variations.length ? (
                  <>
                    <h3 className="mb-2 mt-3 text-sm font-semibold">{variationLabel(product)}</h3>
                    <VariationButtons productSlug={product.slug} variations={variations} selectedId={selected?.id} />
                  </>
                ) : (
                  <ShopNoResults title={FA.nothingFound} text={FA.shopEmpty} />
                )}
              </div>
            </div>

            <div className="max-lg:mx-auto max-lg:w-full max-lg:max-w-[1208px] max-lg:px-4">
              <div className="mt-3">
                <PhysicalStickyCart>{cart}</PhysicalStickyCart>
              </div>
              <PhysicalProductAccordions
                description={description}
                details={details}
                guide={guide}
                guideImage={guideImage}
                guideTitle={FA.buyGuide}
              />
            </div>
          </div>

          <PhysicalProductGallery
            key={`d-${selected?.id || "none"}`}
            images={images}
            title={heading}
            variant="desktop"
          />
        </div>

        <div className="mx-auto mt-8 w-full max-w-[1208px] space-y-8 px-4 pb-24 lg:space-y-10 lg:px-0 lg:pb-10">
          {relatedGrid}
          <CommentsCard comments={comments} slug={product.slug} nextPath={productPath} />
        </div>
      </div>
    </>
  );
}
