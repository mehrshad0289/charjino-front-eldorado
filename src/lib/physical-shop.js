import { cache } from "react";
import { apiPaths } from "./api-paths";
import { ApiError, serverFetch } from "./server-fetcher";
import { decodePhysicalSlug } from "./physical-path";

export {
  decodePhysicalSlug,
  encodePhysicalSlug,
  physicalBestOffer,
  physicalCardVariation,
  physicalCategoryPath,
  physicalMediaSrc,
  physicalCategoryIntro,
  physicalPlainText,
  physicalProductHeading,
  physicalProductPath,
  physicalRequestedVariationId,
  physicalSeoDescription,
  physicalVariationOffers,
  variationPay,
} from "./physical-path";

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function decodeSlug(value) {
  return decodePhysicalSlug(value);
}

function mapNode(node) {
  const slug = asString(node?.slug);
  const name = asString(node?.name);
  if (!slug || !name) return null;
  const children = (Array.isArray(node?.children) ? node.children : []).map(mapNode).filter(Boolean);
  return {
    id: node?.id ?? null,
    name,
    slug,
    description: asString(node?.description),
    children,
  };
}

export function findPhysicalNode(node, slug) {
  if (!node) return null;
  if (node.slug === slug) return node;
  for (const child of node.children || []) {
    const hit = findPhysicalNode(child, slug);
    if (hit) return hit;
  }
  return null;
}

export function physicalNodeIds(node, out = []) {
  if (!node) return out;
  if (node.id != null) out.push(Number(node.id));
  for (const child of node.children || []) physicalNodeIds(child, out);
  return out;
}

function flattenNodes(node, out = []) {
  if (!node) return out;
  out.push(node);
  for (const child of node.children || []) flattenNodes(child, out);
  return out;
}

async function loadPage(slug, query) {
  return serverFetch(apiPaths.physicalCategory(slug, query));
}

async function loadProducts(slug) {
  const products = [];
  let page = 1;
  let last = 1;
  do {
    const data = await loadPage(slug, `per_page=100&page=${page}`);
    if (Array.isArray(data?.products)) products.push(...data.products);
    last = Number(data?.meta?.last_page) || 1;
    page += 1;
  } while (page <= last && page <= 8);
  return products;
}

export const loadPhysicalShelf = cache(async function loadPhysicalShelf(slug) {
  const key = decodeSlug(slug);
  if (!key) return null;

  let activePage;
  try {
    activePage = await loadPage(key, "per_page=1");
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return null;
    throw error;
  }

  let rootPage = activePage;
  const seen = new Set([key]);
  let guard = 0;
  while (rootPage?.category?.parent?.slug && guard < 8) {
    const parentSlug = asString(rootPage.category.parent.slug);
    if (!parentSlug || seen.has(parentSlug)) break;
    seen.add(parentSlug);
    rootPage = await loadPage(parentSlug, "per_page=1");
    guard += 1;
  }

  const current = rootPage?.category?.current;
  const tree = mapNode({
    id: current?.id,
    name: current?.name,
    slug: current?.slug,
    description: current?.description,
    children: rootPage?.category?.children,
  });
  if (!tree) return null;

  const activeCurrent = mapNode(activePage?.category?.current);
  const activeNode = findPhysicalNode(tree, key);
  if (activeNode && activeCurrent?.description && !activeNode.description) {
    activeNode.description = activeCurrent.description;
  }

  if (!findPhysicalNode(tree, key)) {
    const extra = mapNode(activePage?.category?.current);
    const parent = findPhysicalNode(tree, asString(activePage?.category?.parent?.slug));
    if (extra && parent) parent.children = [...(parent.children || []), extra];
  }

  const nodes = flattenNodes(tree);
  if (!nodes.some((node) => node.slug === key)) {
    const extra = mapNode(activePage?.category?.current);
    if (extra) nodes.push(extra);
  }

  const batches = await Promise.all(
    nodes.map(async (node) => {
      try {
        return await loadProducts(node.slug);
      } catch (error) {
        if (error instanceof ApiError && (error.statusCode === 404 || error.statusCode === 400)) return [];
        throw error;
      }
    }),
  );

  const products = [];
  const ids = new Set();
  for (const batch of batches) {
    for (const product of batch) {
      const id = product?.slug || product?.id;
      if (id == null || ids.has(String(id))) continue;
      ids.add(String(id));
      products.push(product);
    }
  }

  return {
    tree,
    activeSlug: key,
    products,
    variationName: asString(activePage?.variation?.name),
  };
});

export function isPhysicalWishlisted(payload, { slug, productId } = {}) {
  const key = decodeSlug(slug);
  const id = Number(productId);
  const rows = Array.isArray(payload?.products)
    ? payload.products
    : Array.isArray(payload)
      ? payload
      : [];
  return rows.some((row) => {
    if (key && decodeSlug(row?.slug) === key) return true;
    if (id > 0 && Number(row?.id) === id) return true;
    return false;
  });
}

export const loadPhysicalProduct = cache(async function loadPhysicalProduct(slug) {
  const key = decodePhysicalSlug(slug);
  if (!key) return null;
  try {
    return await serverFetch(apiPaths.physicalProduct(key));
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return null;
    throw error;
  }
});
