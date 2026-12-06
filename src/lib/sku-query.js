export function skuIdFromQuery(raw) {
  const value = Array.isArray(raw) ? raw[0] : raw;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function splitPathQuery(href) {
  const path = typeof href === "string" ? href.trim() : "";
  if (!path) return { pathname: "", search: "" };
  const cut = path.indexOf("?");
  if (cut < 0) return { pathname: path, search: "" };
  return { pathname: path.slice(0, cut), search: path.slice(cut + 1) };
}

/** Google canonical / og:url — never include ?sku=. */
export function pathWithoutSku(href) {
  const { pathname, search } = splitPathQuery(href);
  if (!pathname) return "";
  if (!search) return pathname;
  const params = new URLSearchParams(search);
  params.delete("sku");
  const next = params.toString();
  return next ? `${pathname}?${next}` : pathname;
}

export function hrefWithSku(href, rawSku) {
  const id = skuIdFromQuery(rawSku);
  const { pathname, search } = splitPathQuery(href);
  if (!pathname || !id) return pathname || (typeof href === "string" ? href : "");
  const params = new URLSearchParams(search);
  params.set("sku", String(id));
  return `${pathname}?${params.toString()}`;
}

export function amountForSku(amounts, rawSku) {
  const id = skuIdFromQuery(rawSku);
  if (!id) return null;
  return (Array.isArray(amounts) ? amounts : []).find((row) => Number(row?.skuId) === id) || null;
}

export function defaultAmount(amounts, rawSku, initialRegion) {
  const list = Array.isArray(amounts) ? amounts : [];
  const preset = amountForSku(list, rawSku);
  if (preset) return preset;
  const region = typeof initialRegion === "string" ? initialRegion.trim() : "";
  if (region) {
    const regionRows = list.filter((row) => !row?.region || row.region === region);
    if (regionRows.length) return regionRows[0];
  }
  return list[0] || null;
}
