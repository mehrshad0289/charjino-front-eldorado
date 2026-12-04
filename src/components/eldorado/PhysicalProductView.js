import ProductBanner from "./ProductBanner";
import ProductBreadcrumb from "./ProductBreadcrumb";
import ProductTitleCard from "./ProductTitleCard";
import ProductDescriptionCard from "./ProductDescriptionCard";
import ShopNoResults from "./ShopNoResults";
import OfferPrice from "./OfferPrice";
import PhysicalAddToCart from "./PhysicalAddToCart";
import PhysicalWishlistButton from "./PhysicalWishlistButton";
import PhysicalCommentForm from "./PhysicalCommentForm";
import PhysicalProductCard from "./PhysicalProductCard";
import { FA } from "./data/faCopy";
import { toFaDigits } from "../../lib/fa-digits";
import { formatTomanNumber } from "../../lib/price";
import { mediaUrl } from "../../lib/store-engine";
import {
  physicalCategoryPath,
  physicalProductPath,
  physicalPlainText,
  variationPay,
} from "../../lib/physical-path";
import { commerceItem } from "../../lib/ga-events";
import { GaViewItem } from "../seo/ga-commerce";

function gallery(product, variation) {
  const rows = [];
  const push = (url, alt) => {
    const href = mediaUrl(url);
    if (!href || rows.some((row) => row.url === href)) return;
    rows.push({ url: href, alt: alt || product?.name || "" });
  };
  if (variation?.primary_image) push(variation.primary_image, variation.value || product?.name);
  for (const image of Array.isArray(variation?.images) ? variation.images : []) {
    push(image?.image, variation?.value || product?.name);
  }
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

function DetailRow({ label, value, dir }) {
  return (
    <div className="flex min-h-12 items-center justify-between border-b-[0.8px] border-cardborder px-4 py-[10px] lg:px-6">
      <span className="text-graytext">{label}</span>
      <span className="font-bold" dir={dir}>
        {value}
      </span>
    </div>
  );
}

function VariationCard({ productSlug, variation, selected }) {
  const offer = variationPay(variation);
  const image = variation?.primary_image || "";
  return (
    <a
      href={physicalProductPath(productSlug, variation.id)}
      aria-current={selected ? "true" : undefined}
      className={`block h-48 overflow-hidden rounded-lg bg-white text-[14px] leading-[21px] shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px,rgba(9,9,11,0.02)_0px_12px_8px_0px] transition-shadow hover:shadow-[rgba(9,9,11,0.10)_0px_4px_8px_0px,rgba(9,9,11,0.06)_0px_16px_16px_0px] ${
        selected ? "outline outline-[0.8px] outline-ink" : ""
      }`}
    >
      <section className="flex h-full flex-col p-[14px]">
        <div className="mb-3 truncate text-[16px] font-bold leading-6">{variation.value || variation.product_name}</div>
        <div className="flex grow items-start justify-between gap-3">
          <p className="line-clamp-2 text-[14px] leading-5 text-graytext">
            موجودی {toFaDigits(Number(variation.quantity ?? 0))}
          </p>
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

function OfferPanel({ product, selected, nextPath, wished }) {
  const offer = variationPay(selected);
  const details = [];
  if (selected?.value) details.push({ label: "واریانت", value: selected.value });
  details.push({ label: "موجودی", value: toFaDigits(Number(selected?.quantity ?? 0)) });
  if (product?.brand?.name) details.push({ label: "برند", value: product.brand.name, dir: "auto" });
  if (selected?.sku) details.push({ label: "SKU", value: selected.sku, dir: "auto" });
  for (const row of attributeRows(product)) details.push(row);
  const banner = selected?.value || product?.name || "";

  return (
    <>
      <div className="bg-white pb-4 lg:hidden">
        <div className="px-4 pt-1">
          {banner ? (
            <div className="flex w-fit items-center gap-[6px] rounded-full border-[0.8px] border-[rgba(71,131,255,0.4)] bg-[rgba(71,131,255,0.08)] px-3 py-1 text-[14px] leading-[19.6px]">
              <span className="font-bold">{banner}</span>
            </div>
          ) : null}
          <div className="mt-3 flex items-baseline gap-3">
            <OfferPrice amount={offer.pay} className="block text-[28px] font-bold leading-[34px]" />
            {offer.onSale ? (
              <span className="text-[16px] text-graytext line-through">{formatTomanNumber(offer.base)}</span>
            ) : null}
          </div>
        </div>
        <div className="mt-3 border-t-[0.8px] border-cardborder">
          {details.map((row) => (
            <DetailRow key={`${row.label}-${row.value}`} label={row.label} value={row.value} dir={row.dir} />
          ))}
        </div>
        <div className="pt-4">
          <PhysicalAddToCart
            productId={product.id}
            variationId={selected.id}
            maxQty={selected.quantity}
            nextPath={nextPath}
            itemName={product?.name}
            priceToman={offer.pay}
          />
          <PhysicalWishlistButton slug={product.slug} wished={wished} nextPath={nextPath} />
        </div>
      </div>

      <div className="hidden overflow-hidden rounded-lg bg-white shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px,rgba(9,9,11,0.02)_0px_12px_8px_0px] lg:block">
        {banner ? (
          <div
            className="flex items-center justify-center gap-[8px] rounded-t-lg p-2 outline-[0.8px] outline-[rgba(71,131,255,0.4)]/40"
            style={{ backgroundImage: "linear-gradient(rgba(71, 131, 255, 0.12), rgba(71, 131, 255, 0.082))" }}
          >
            <strong className="block font-bold">{banner}</strong>
          </div>
        ) : null}
        <div className="flex flex-col gap-[16px] border-b-[0.8px] border-cardborder px-6 pb-4 pt-6">
          <div className="flex items-baseline gap-3">
            <OfferPrice amount={offer.pay} className="block text-[24px] font-bold leading-[28.8px]" />
            {offer.onSale ? <span className="text-[14px] text-graytext line-through">{formatTomanNumber(offer.base)}</span> : null}
          </div>
        </div>
        {details.map((row) => (
          <DetailRow key={`${row.label}-${row.value}`} label={row.label} value={row.value} dir={row.dir} />
        ))}
        <div className="pt-4">
          <PhysicalAddToCart
            productId={product.id}
            variationId={selected.id}
            maxQty={selected.quantity}
            nextPath={nextPath}
            itemName={product?.name}
            priceToman={offer.pay}
          />
          <PhysicalWishlistButton slug={product.slug} wished={wished} nextPath={nextPath} />
        </div>
      </div>
    </>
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
  const backHref = categorySlug ? physicalCategoryPath(categorySlug) : "/physical";
  const variations = Array.isArray(product?.variations) ? product.variations : [];
  const images = gallery(product, selected);
  const attrs = attributeRows(product);
  const description = physicalPlainText(product?.description);
  const chips = attrs.slice(0, 4).map((row) => row.label);

  const variationGrid = variations.length ? (
    <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
      {variations.map((row) => (
        <VariationCard key={row.id} productSlug={product.slug} variation={row} selected={selected?.id === row.id} />
      ))}
    </div>
  ) : (
    <ShopNoResults title={FA.nothingFound} text={FA.shopEmpty} />
  );

  const relatedGrid =
    Array.isArray(related) && related.length > 0 ? (
      <section className="px-4 pb-10 lg:px-0 lg:pb-14">
        <h2 className="mb-4 text-start text-[24px] font-bold leading-normal">محصولات مرتبط</h2>
        <div className="grid grid-cols-1 items-start gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {related.map((row) => (
            <PhysicalProductCard key={row.id ?? row.slug} product={row} />
          ))}
        </div>
      </section>
    ) : null;

  const descriptionCard = description ? (
    <ProductDescriptionCard
      copy={{
        title: "توضیحات محصول",
        chips,
        description,
      }}
    />
  ) : null;

  return (
    <>
      <GaViewItem
        item={commerceItem({
          item_id: selected?.id || product?.id,
          item_name: product?.name,
          item_category: "physical",
          priceToman: variationPay(selected).pay,
        })}
      />
      <ProductBanner
        game={{
          name: categoryName,
          backHref,
          backLabel: "بازگشت به دسته",
          icon: product?.primary_image || "",
        }}
      />
      <ProductBreadcrumb backHref={backHref} backLabel="بازگشت به دسته" />
      <div className="mx-auto w-full max-w-[1208px] px-0 lg:px-6">
        <div className="flex flex-col lg:hidden">
          <ProductTitleCard product={{ title: product?.name || "", images }} />
          <div className="bg-page px-4 pb-4 pt-4">{variationGrid}</div>
          {selected ? (
            <OfferPanel product={product} selected={selected} nextPath={productPath} wished={wished} />
          ) : (
            <div className="bg-white pb-4 lg:hidden">
              <PhysicalWishlistButton slug={product.slug} wished={wished} nextPath={productPath} />
            </div>
          )}
          {descriptionCard ? <div className="px-4 pb-4 pt-4">{descriptionCard}</div> : null}
          <div className="px-4 pb-4">
            <CommentsCard comments={comments} slug={product.slug} nextPath={productPath} />
          </div>
          {relatedGrid}
        </div>

        <div className="mt-4 hidden gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_444px] lg:items-start">
          <div className="flex min-w-0 flex-col gap-6">
            <ProductTitleCard product={{ title: product?.name || "", images }} />
            {variationGrid}
            {descriptionCard}
            <CommentsCard comments={comments} slug={product.slug} nextPath={productPath} />
          </div>
          <aside className="flex flex-col gap-6 lg:sticky lg:top-[var(--shop-header-h)]">
            {selected ? (
              <OfferPanel product={product} selected={selected} nextPath={productPath} wished={wished} />
            ) : (
              <div className="hidden overflow-hidden rounded-lg bg-white shadow-[rgba(9,9,11,0.05)_0px_2px_4px_0px,rgba(9,9,11,0.02)_0px_12px_8px_0px] lg:block">
                <PhysicalWishlistButton slug={product.slug} wished={wished} nextPath={productPath} />
              </div>
            )}
          </aside>
        </div>

        <div className="hidden lg:block lg:mt-10">{relatedGrid}</div>
      </div>
    </>
  );
}
