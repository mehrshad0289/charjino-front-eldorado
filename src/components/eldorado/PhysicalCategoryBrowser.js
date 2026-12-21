"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import EldSelect from "./EldSelect";
import DualRangeSlider from "./DualRangeSlider";
import ShopBottomSheet from "./ShopBottomSheet";
import ShopNoResults from "./ShopNoResults";
import ShopPagination from "./ShopPagination";
import PhysicalProductCard from "./PhysicalProductCard";
import { FA } from "./data/faCopy";
import { toFaDigits } from "../../lib/fa-digits";
import { formatTomanNumber } from "../../lib/price";
import { bandEdge, rangeFromBounds } from "../../lib/numeric-facet";
import { encodePhysicalSlug, physicalVariationCards, variationPay } from "../../lib/physical-path";
import { physicalCategoryPath } from "../../lib/physical-path";

const SORTS = [
  { id: "newest", label: FA.sortRecommended },
  { id: "price_asc", label: FA.sortPriceAsc },
  { id: "price_desc", label: FA.sortPriceDesc },
];

function SearchIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-filtertext">
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
      <path d="m16 16 5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function Chevron() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 5h16l-6.2 8.1V19l-3.6 1.8v-7.7L4 5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}

function CategoryTree({ node, activeSlug, depth = 0 }) {
  if (!node?.slug) return null;
  const active = node.slug === activeSlug;
  return (
    <div>
      <Link
        href={`/physical/c/${encodePhysicalSlug(node.slug)}`}
        aria-current={active ? "page" : undefined}
        className={`flex h-9 items-center rounded-lg text-[14px] leading-5 ${
          active ? "bg-badgebg font-bold text-ink" : "text-ink hover:bg-page"
        }`}
        style={{ paddingInlineStart: 8 + depth * 16, paddingInlineEnd: 8 }}
      >
        {node.name}
      </Link>
      {(node.children || []).map((child) => (
        <CategoryTree key={child.slug} node={child} activeSlug={activeSlug} depth={depth + 1} />
      ))}
    </div>
  );
}

function listingHref(path, next) {
  const params = new URLSearchParams();
  if (next.search) params.set("search", next.search);
  for (const value of next.attribute || []) params.append("attribute", value);
  if (next.variation) params.set("variation", next.variation);
  if (next.sort && next.sort !== "newest") params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

export default function PhysicalCategoryBrowser({
  tree,
  activeSlug,
  products = [],
  variationName = "",
  attributes = [],
  variation = null,
  meta,
  query = {},
}) {
  const router = useRouter();
  const path = physicalCategoryPath(activeSlug);
  const [draftSearch, setDraftSearch] = useState(query.search || "");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [facetQuery, setFacetQuery] = useState({});
  const [filterOpen, setFilterOpen] = useState(false);

  const selectedAttributes = Array.isArray(query.attribute) ? query.attribute : [];
  const selectedVariation = query.variation || "";
  const sort = query.sort || "newest";

  function go(next) {
    router.push(
      listingHref(path, {
        search: next.search ?? query.search ?? "",
        attribute: next.attribute ?? selectedAttributes,
        variation: next.variation ?? selectedVariation,
        sort: next.sort ?? sort,
        page: next.page ?? 1,
      }),
    );
  }

  const facets = useMemo(() => {
    const rows = [];
    const variationValues = Array.isArray(variation?.variationValues) ? variation.variationValues : [];
    if (variationValues.length > 0) {
      rows.push({
        key: "variation",
        label: variationName || variation?.name || "متغیر",
        options: variationValues
          .map((row) => String(row?.value || "").trim())
          .filter(Boolean)
          .map((value) => ({ value })),
      });
    }
    for (const attr of attributes) {
      const name = String(attr?.name || "").trim();
      const values = (Array.isArray(attr?.values) ? attr.values : [])
        .map((row) => String(row?.value || "").trim())
        .filter(Boolean);
      if (!name || values.length === 0) continue;
      rows.push({
        key: `attr:${attr.id || name}`,
        label: name,
        options: values.map((value) => ({ value })),
      });
    }
    return rows;
  }, [attributes, variation, variationName]);

  const cards = useMemo(
    () => physicalVariationCards(products, { variationValue: selectedVariation }),
    [products, selectedVariation],
  );

  const pricedCards = useMemo(() => {
    const min = bandEdge(priceMin);
    const max = bandEdge(priceMax);
    const filtered = cards.filter((card) => {
      const pay = variationPay(card.variation).pay;
      if (min != null && pay < min) return false;
      if (max != null && pay > max) return false;
      return true;
    });
    if (sort === "price_asc") {
      return [...filtered].sort((a, b) => variationPay(a.variation).pay - variationPay(b.variation).pay);
    }
    if (sort === "price_desc") {
      return [...filtered].sort((a, b) => variationPay(b.variation).pay - variationPay(a.variation).pay);
    }
    return filtered;
  }, [cards, priceMin, priceMax, sort]);

  const priceExtent = useMemo(() => {
    const amounts = cards.map((card) => variationPay(card.variation).pay).filter((value) => value > 0);
    if (!amounts.length) return null;
    return { min: 0, max: Math.max(...amounts) };
  }, [cards]);

  function toggleAttribute(value) {
    const next = selectedAttributes.includes(value)
      ? selectedAttributes.filter((item) => item !== value)
      : [...selectedAttributes, value];
    go({ attribute: next, page: 1 });
  }

  function toggleVariation(value) {
    go({ variation: selectedVariation === value ? "" : value, page: 1 });
  }

  const chips = useMemo(() => {
    const list = [];
    if (priceMin || priceMax) {
      const from = priceMin ? formatTomanNumber(priceMin) : "۰";
      const to = priceMax ? formatTomanNumber(priceMax) : "∞";
      list.push({
        id: "price",
        label: `قیمت ${from} تا ${to}`,
        clear: () => {
          setPriceMin("");
          setPriceMax("");
        },
      });
    }
    if (selectedVariation) {
      list.push({
        id: `variation:${selectedVariation}`,
        label: `${variationName || "متغیر"}: ${selectedVariation}`,
        clear: () => go({ variation: "", page: 1 }),
      });
    }
    for (const value of selectedAttributes) {
      list.push({
        id: `attr:${value}`,
        label: value,
        clear: () => toggleAttribute(value),
      });
    }
    return list;
  }, [priceMin, priceMax, selectedVariation, selectedAttributes, variationName]);

  function clearFilters() {
    setPriceMin("");
    setPriceMax("");
    setDraftSearch("");
    go({ search: "", attribute: [], variation: "", sort: "newest", page: 1 });
  }

  function onPriceRange({ min, max }) {
    const next = rangeFromBounds(min, max, priceExtent);
    setPriceMin(next.min);
    setPriceMax(next.max);
  }

  const filters = (
    <div className="border-t border-cardborder">
      <details open className="group border-b border-cardborder py-5">
        <summary className="flex cursor-pointer list-none items-center justify-between font-bold marker:content-none [&::-webkit-details-marker]:hidden">
          <span>{FA.physicalCategoryFilter}</span>
          <span className="transition group-open:rotate-180">
            <Chevron />
          </span>
        </summary>
        <div className="mt-3">
          <CategoryTree node={tree} activeSlug={activeSlug} />
        </div>
      </details>
      {priceExtent ? (
        <details open className="group border-b border-cardborder py-5">
          <summary className="flex cursor-pointer list-none items-center justify-between font-bold marker:content-none [&::-webkit-details-marker]:hidden">
            <span>قیمت (تومان)</span>
            <span className="transition group-open:rotate-180">
              <Chevron />
            </span>
          </summary>
          <div className="mt-3">
            <DualRangeSlider
              label="قیمت (تومان)"
              min={priceExtent.min}
              max={priceExtent.max}
              valueMin={bandEdge(priceMin) ?? priceExtent.min}
              valueMax={bandEdge(priceMax) ?? priceExtent.max}
              onChange={onPriceRange}
              formatValue={(value) => formatTomanNumber(String(Math.round(value)))}
            />
          </div>
        </details>
      ) : null}
      {facets.map((facet) => {
        const search = (facetQuery[facet.key] || "").trim().toLowerCase();
        const options = search
          ? facet.options.filter((option) => option.value.toLowerCase().includes(search))
          : facet.options;
        return (
          <details key={facet.key} open className="group border-b border-cardborder py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between font-bold marker:content-none [&::-webkit-details-marker]:hidden">
              <span>{facet.label}</span>
              <span className="transition group-open:rotate-180">
                <Chevron />
              </span>
            </summary>
            <div className="mt-3">
              {facet.options.length > 6 ? (
                <div className="relative mb-3">
                  <input
                    type="search"
                    value={facetQuery[facet.key] || ""}
                    onChange={(event) => setFacetQuery((current) => ({ ...current, [facet.key]: event.target.value }))}
                    placeholder={`جستجوی ${facet.label}`}
                    aria-label={`جستجوی ${facet.label}`}
                    className="h-[42px] w-full rounded-lg border-2 border-inputgray bg-inputgray pe-10 ps-3 text-[14px] outline-none placeholder:text-filtertext focus:border-focusblue focus:bg-white"
                  />
                  <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center">
                    <SearchIcon />
                  </span>
                </div>
              ) : null}
              <div className="flex flex-col gap-3">
                {options.map((option) => {
                  const checked =
                    facet.key === "variation"
                      ? selectedVariation === option.value
                      : selectedAttributes.includes(option.value);
                  return (
                    <label key={option.value} className="flex items-center justify-between gap-2 text-[14px] leading-5">
                      <span className="flex min-w-0 items-center gap-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            facet.key === "variation" ? toggleVariation(option.value) : toggleAttribute(option.value)
                          }
                        />
                        <span className="truncate">{option.value}</span>
                      </span>
                    </label>
                  );
                })}
                {options.length === 0 ? <p className="text-[13px] text-filtertext">موردی نیست</p> : null}
              </div>
            </div>
          </details>
        );
      })}
    </div>
  );

  const sidebar = (
    <div className="lg:sticky lg:top-[var(--shop-header-h)] lg:max-h-[calc(100vh-var(--shop-header-h))] lg:overflow-y-auto lg:pe-4">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-[20px] font-bold leading-[30px]">{FA.filters}</h2>
        {chips.length ? (
          <button type="button" onClick={clearFilters} className="text-[14px] font-bold text-linkblue">
            {FA.clearFilters}
          </button>
        ) : null}
      </div>
      {filters}
    </div>
  );

  const chipRow =
    chips.length > 0 ? (
      <div className="mb-5 flex flex-wrap gap-2">
        {chips.map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={chip.clear}
            aria-label={`حذف فیلتر ${chip.label}`}
            className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[14px] leading-5 outline outline-[0.8px] outline-cardborder"
          >
            <span>{chip.label}</span>
            <span aria-hidden="true" className="text-filtertext">
              ×
            </span>
          </button>
        ))}
      </div>
    ) : null;

  const searchField = (
    <form
      className="relative min-w-0 w-full"
      onSubmit={(event) => {
        event.preventDefault();
        go({ search: draftSearch.trim(), page: 1 });
      }}
    >
      <input
        type="search"
        value={draftSearch}
        onChange={(event) => setDraftSearch(event.target.value)}
        placeholder={FA.physicalProductSearch}
        aria-label={FA.physicalProductSearch}
        className="block h-[42px] w-full rounded-lg border-2 border-inputgray bg-inputgray pe-10 ps-3 text-[14px] outline-none placeholder:text-filtertext focus:border-focusblue focus:bg-white"
      />
      <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center">
        <SearchIcon />
      </span>
    </form>
  );

  const countText = `${toFaDigits(pricedCards.length)} محصول`;
  const keep = {
    search: query.search || "",
    attribute: selectedAttributes,
    variation: selectedVariation,
    sort: sort !== "newest" ? sort : "",
  };

  return (
    <div className="mx-auto flex w-full max-w-[1208px] flex-col gap-6 px-4 pb-16 pt-4 lg:flex-row lg:items-start lg:gap-8 lg:px-6 lg:pt-7">
      <aside className="hidden w-full shrink-0 lg:block lg:w-64">{sidebar}</aside>
      <div className="min-w-0 flex-1">
        <div className="mb-4 lg:hidden">
          <div className="mb-4 flex items-center gap-2">
            <div className="min-w-0 flex-1">{searchField}</div>
            <button
              type="button"
              onClick={() => setFilterOpen(true)}
              aria-label={FA.filters}
              aria-expanded={filterOpen}
              className={`relative flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-lg bg-white text-ink outline outline-1 ${
                chips.length ? "outline-ink" : "outline-cardborder"
              }`}
            >
              <FilterIcon />
            </button>
          </div>
          {chipRow}
          <div className="flex min-h-10 items-center justify-between gap-3">
            <p className="text-[14px] leading-[14px] text-filtertext">{countText}</p>
            <EldSelect
              className="w-[11rem]"
              ariaLabel={FA.sortBy}
              value={sort}
              onChange={(value) => go({ sort: value, page: 1 })}
              options={SORTS.map((item) => ({ value: item.id, label: item.label }))}
            />
          </div>
        </div>
        <div className="mb-5 hidden gap-4 lg:flex lg:items-center lg:justify-between">
          <div className="w-full max-w-[340px]">{searchField}</div>
          <EldSelect
            className="w-[12.5rem]"
            ariaLabel={FA.sortBy}
            value={sort}
            onChange={(value) => go({ sort: value, page: 1 })}
            options={SORTS.map((item) => ({ value: item.id, label: item.label }))}
          />
        </div>
        <div className="hidden lg:block">
          {chipRow}
          <p className="mb-5 text-[14px] leading-[14px] text-filtertext">{countText}</p>
        </div>
        {pricedCards.length === 0 ? (
          <ShopNoResults title={FA.nothingFound} text={FA.shopEmpty} />
        ) : (
          <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {pricedCards.map((card) => (
              <PhysicalProductCard key={card.key} product={card.product} variation={card.variation} />
            ))}
          </div>
        )}
        <ShopPagination path={path} page={meta?.current_page || 1} totalPages={meta?.last_page || 1} keep={keep} />
      </div>
      <ShopBottomSheet
        open={filterOpen}
        title={FA.filters}
        onClose={() => setFilterOpen(false)}
        footer={
          <button
            type="button"
            onClick={() => setFilterOpen(false)}
            className="inline-flex min-h-[42px] w-full items-center justify-center rounded-lg bg-brand text-[14px] font-bold text-ink"
          >
            {FA.applyFilters}
          </button>
        }
      >
        {filters}
      </ShopBottomSheet>
    </div>
  );
}
