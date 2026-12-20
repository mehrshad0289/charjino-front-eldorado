"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import EldSelect from "./EldSelect";
import DualRangeSlider from "./DualRangeSlider";
import ShopBottomSheet from "./ShopBottomSheet";
import ShopNoResults from "./ShopNoResults";
import PhysicalProductCard from "./PhysicalProductCard";
import { FA } from "./data/faCopy";
import { toFaDigits } from "../../lib/fa-digits";
import { formatTomanNumber } from "../../lib/price";
import { bandEdge, rangeFromBounds } from "../../lib/numeric-facet";
import { encodePhysicalSlug } from "../../lib/physical-path";

const SORTS = [
  { id: "newest", label: FA.sortRecommended },
  { id: "price_asc", label: FA.sortPriceAsc },
  { id: "price_desc", label: FA.sortPriceDesc },
];

function findNode(node, slug) {
  if (!node) return null;
  if (node.slug === slug) return node;
  for (const child of node.children || []) {
    const hit = findNode(child, slug);
    if (hit) return hit;
  }
  return null;
}

function collectIds(node, out = []) {
  if (!node) return out;
  if (node.id != null) out.push(Number(node.id));
  for (const child of node.children || []) collectIds(child, out);
  return out;
}

function plain(value) {
  return String(value || "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function unitPrice(product) {
  const offer = priceOffer(product);
  return offer.pay;
}

function priceOffer(product) {
  const variations = Array.isArray(product?.variations) ? product.variations : [];
  let best = null;
  for (const row of variations) {
    const base = Number(row?.price);
    if (!Number.isFinite(base) || base <= 0) continue;
    const sale = row?.is_sale && Number(row.sale_price) > 0 ? Number(row.sale_price) : 0;
    const pay = sale > 0 && sale < base ? sale : base;
    if (!best || pay < best.pay) best = { pay, base: sale > 0 && sale < base ? base : pay };
  }
  return best || { pay: 0, base: 0 };
}

function attributeRows(product) {
  return (Array.isArray(product?.attributes) ? product.attributes : [])
    .map((row) => ({
      name: String(row?.attribute?.name || "").trim(),
      value: String(row?.value || "").trim(),
    }))
    .filter((row) => row.name && row.value);
}

function variationValues(product) {
  return (Array.isArray(product?.variations) ? product.variations : [])
    .map((row) => String(row?.value || "").trim())
    .filter(Boolean);
}

function productText(product) {
  const attrs = attributeRows(product)
    .map((row) => `${row.name} ${row.value}`)
    .join(" ");
  const variations = (product?.variations || []).map((row) => `${row?.value || ""} ${row?.sku || ""}`).join(" ");
  return `${product?.name || ""} ${plain(product?.description)} ${product?.category?.name || ""} ${attrs} ${variations}`.toLowerCase();
}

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

export default function PhysicalCategoryBrowser({ tree, activeSlug, products = [], variationName = "" }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [picked, setPicked] = useState({});
  const [facetQuery, setFacetQuery] = useState({});
  const [filterOpen, setFilterOpen] = useState(false);

  const activeNode = findNode(tree, activeSlug) || tree;
  const scopeIds = useMemo(() => new Set(collectIds(activeNode)), [activeNode]);
  const scoped = useMemo(
    () =>
      products.filter((product) => {
        const id = Number(product?.category_id);
        if (scopeIds.size === 0) return true;
        return scopeIds.has(id);
      }),
    [products, scopeIds],
  );

  const facets = useMemo(() => {
    const groups = new Map();
    const variations = new Map();
    for (const product of scoped) {
      for (const row of attributeRows(product)) {
        const bucket = groups.get(row.name) || new Map();
        bucket.set(row.value, (bucket.get(row.value) || 0) + 1);
        groups.set(row.name, bucket);
      }
      for (const value of variationValues(product)) {
        variations.set(value, (variations.get(value) || 0) + 1);
      }
    }
    const rows = [...groups.entries()].map(([name, values]) => ({
      key: `attr:${name}`,
      label: name,
      options: [...values.entries()].map(([value, count]) => ({ value, count })),
    }));
    if (variations.size > 0) {
      rows.unshift({
        key: "variation",
        label: variationName || "متغیر",
        options: [...variations.entries()].map(([value, count]) => ({ value, count })),
      });
    }
    return rows;
  }, [scoped, variationName]);

  const priceExtent = useMemo(() => {
    const amounts = scoped.map(unitPrice).filter((value) => value > 0);
    if (!amounts.length) return null;
    return { min: 0, max: Math.max(...amounts) };
  }, [scoped]);

  function toggleValue(key, value) {
    setPicked((current) => {
      const list = current[key] || [];
      const next = list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
      return { ...current, [key]: next };
    });
  }

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const min = bandEdge(priceMin);
    const max = bandEdge(priceMax);
    let filtered = scoped.filter((product) => {
      if (q && !productText(product).includes(q)) return false;
      const price = unitPrice(product);
      if (min != null && price < min) return false;
      if (max != null && price > max) return false;
      for (const facet of facets) {
        const selected = picked[facet.key] || [];
        if (!selected.length) continue;
        if (facet.key === "variation") {
          const values = variationValues(product);
          if (!selected.some((value) => values.includes(value))) return false;
          continue;
        }
        const attrs = attributeRows(product);
        const name = facet.label;
        if (!selected.some((value) => attrs.some((row) => row.name === name && row.value === value))) return false;
      }
      return true;
    });
    if (sort === "price_asc") filtered = [...filtered].sort((a, b) => unitPrice(a) - unitPrice(b));
    else if (sort === "price_desc") filtered = [...filtered].sort((a, b) => unitPrice(b) - unitPrice(a));
    else {
      filtered = [...filtered].sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
    }
    return filtered;
  }, [scoped, query, priceMin, priceMax, picked, facets, sort]);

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
    for (const facet of facets) {
      for (const value of picked[facet.key] || []) {
        list.push({
          id: `${facet.key}:${value}`,
          label: `${facet.label}: ${value}`,
          clear: () => toggleValue(facet.key, value),
        });
      }
    }
    return list;
  }, [priceMin, priceMax, picked, facets]);

  function clearFilters() {
    setPriceMin("");
    setPriceMax("");
    setPicked({});
    setFacetQuery({});
    setQuery("");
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
                  const checked = (picked[facet.key] || []).includes(option.value);
                  return (
                    <label key={option.value} className="flex items-center justify-between gap-2 text-[14px] leading-5">
                      <span className="flex min-w-0 items-center gap-2">
                        <input type="checkbox" checked={checked} onChange={() => toggleValue(facet.key, option.value)} />
                        <span className="truncate">{option.value}</span>
                      </span>
                      <span className="text-filtertext">{toFaDigits(option.count)}</span>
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
    <div className="relative min-w-0 w-full">
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={FA.physicalProductSearch}
        aria-label={FA.physicalProductSearch}
        className="block h-[42px] w-full rounded-lg border-2 border-inputgray bg-inputgray pe-10 ps-3 text-[14px] outline-none placeholder:text-filtertext focus:border-focusblue focus:bg-white"
      />
      <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center">
        <SearchIcon />
      </span>
    </div>
  );

  const countText = `${toFaDigits(rows.length)} محصول`;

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
              onChange={setSort}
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
            onChange={setSort}
            options={SORTS.map((item) => ({ value: item.id, label: item.label }))}
          />
        </div>
        <div className="hidden lg:block">
          {chipRow}
          <p className="mb-5 text-[14px] leading-[14px] text-filtertext">{countText}</p>
        </div>
        {rows.length === 0 ? (
          <ShopNoResults title={FA.nothingFound} text={FA.shopEmpty} />
        ) : (
          <div className="grid grid-cols-2 items-start gap-3 sm:grid-cols-3 lg:grid-cols-4 lg:gap-6">
            {rows.map((product) => (
              <PhysicalProductCard key={product.slug || product.id} product={product} />
            ))}
          </div>
        )}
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
