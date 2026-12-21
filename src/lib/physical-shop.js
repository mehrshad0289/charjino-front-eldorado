import { cache } from "react";
import { apiPaths } from "./api-paths";
import { burstAsync } from "./request-burst";
import { ApiError, serverFetch } from "./server-fetcher";
import { decodePhysicalSlug } from "./physical-path";

export {
  decodePhysicalSlug,
  encodePhysicalSlug,
  physicalBestOffer,
  physicalCardVariation,
  physicalFirstPricedVariation,
  physicalVariationCards,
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

function firstParam(value) {
  if (Array.isArray(value)) return String(value[0] ?? "").trim();
  return String(value ?? "").trim();
}

function allParams(value) {
  if (Array.isArray(value)) return value.map((item) => String(item ?? "").trim()).filter(Boolean);
  const text = String(value ?? "").trim();
  return text ? [text] : [];
}

export function physicalUiSortToApi(sort) {
  if (sort === "price_asc" || sort === "min") return "min";
  if (sort === "price_desc" || sort === "max") return "max";
  if (sort === "oldest") return "oldest";
  return "latest";
}

export function physicalApiSortToUi(sortBy) {
  if (sortBy === "min") return "price_asc";
  if (sortBy === "max") return "price_desc";
  return "newest";
}

export function physicalShopQuery(searchParams = {}, { perPage = 20 } = {}) {
  const params = new URLSearchParams();
  const search = firstParam(searchParams.search);
  if (search) params.set("search", search);
  for (const value of allParams(searchParams.attribute)) params.append("attribute[]", value);
  const variation = firstParam(searchParams.variation);
  if (variation) params.set("variation", variation);
  const filter = firstParam(searchParams.filter);
  if (filter === "on_sale") params.set("filter", "on_sale");
  params.set("sortBy", physicalUiSortToApi(firstParam(searchParams.sortBy) || firstParam(searchParams.sort) || "newest"));
  const page = Number.parseInt(firstParam(searchParams.page) || "1", 10);
  params.set("page", String(Number.isFinite(page) && page > 0 ? page : 1));
  params.set("per_page", String(perPage));
  return params.toString();
}

async function loadCategoryTree(slug) {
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

  return { key, tree, activePage };
}

export const loadPhysicalCategoryListing = cache(async function loadPhysicalCategoryListing(slug, searchParams = {}) {
  const packed = await loadCategoryTree(slug);
  if (!packed) return null;
  const query = physicalShopQuery(searchParams);
  let pageData;
  try {
    pageData = await loadPage(packed.key, query);
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return null;
    throw error;
  }

  const products = Array.isArray(pageData?.products) ? pageData.products : [];
  const children = Array.isArray(pageData?.category?.children) ? pageData.category.children : [];
  if (products.length === 0 && children.length > 0) {
    try {
      pageData = await serverFetch(apiPaths.physicalCategoryProducts(packed.key, query));
    } catch (error) {
      if (!(error instanceof ApiError && (error.statusCode === 400 || error.statusCode === 404))) throw error;
      const batches = await Promise.all(
        children.map(async (child) => {
          const childSlug = asString(child?.slug);
          if (!childSlug) return [];
          try {
            const childPage = await loadPage(childSlug, query);
            return Array.isArray(childPage?.products) ? childPage.products : [];
          } catch (childError) {
            if (childError instanceof ApiError && (childError.statusCode === 404 || childError.statusCode === 400)) return [];
            throw childError;
          }
        }),
      );
      const merged = [];
      const ids = new Set();
      for (const batch of batches) {
        for (const product of batch) {
          const id = product?.slug || product?.id;
          if (id == null || ids.has(String(id))) continue;
          ids.add(String(id));
          merged.push(product);
        }
      }
      pageData = {
        ...pageData,
        products: merged,
        meta: {
          current_page: 1,
          last_page: 1,
          per_page: merged.length || 20,
          total: merged.length,
        },
      };
    }
  }

  const meta = pageData?.meta || {};
  const lastPage = Math.max(1, Number(meta.last_page) || 1);
  const currentPage = Math.max(1, Number(meta.current_page) || 1);
  const requestedPage = Number.parseInt(firstParam(searchParams.page) || "1", 10) || 1;
  if (requestedPage > lastPage && Number(meta.total) > 0) {
    return loadPhysicalCategoryListing(slug, { ...searchParams, page: String(lastPage) });
  }

  return {
    tree: packed.tree,
    activeSlug: packed.key,
    products: Array.isArray(pageData?.products) ? pageData.products : [],
    attributes: Array.isArray(pageData?.attributes) ? pageData.attributes : [],
    variation: pageData?.variation || null,
    variationName: asString(pageData?.variation?.name),
    meta: {
      current_page: currentPage,
      last_page: lastPage,
      per_page: Number(meta.per_page) || 20,
      total: Number(meta.total) || 0,
    },
    query: {
      search: firstParam(searchParams.search),
      attribute: allParams(searchParams.attribute),
      variation: firstParam(searchParams.variation),
      sort: physicalApiSortToUi(physicalUiSortToApi(firstParam(searchParams.sortBy) || firstParam(searchParams.sort) || "newest")),
      page: currentPage,
    },
  };
});

export const loadPhysicalHubProducts = cache(async function loadPhysicalHubProducts(searchParams = {}) {
  const query = physicalShopQuery(searchParams);
  try {
    const data = await serverFetch(apiPaths.physicalProducts(query));
    const meta = data?.meta || {};
    const lastPage = Math.max(1, Number(meta.last_page) || 1);
    const requestedPage = Number.parseInt(firstParam(searchParams.page) || "1", 10) || 1;
    if (requestedPage > lastPage && Number(meta.total) > 0) {
      return loadPhysicalHubProducts({ ...searchParams, page: String(lastPage) });
    }
    return {
      products: Array.isArray(data?.products) ? data.products : [],
      meta: {
        current_page: Number(meta.current_page) || 1,
        last_page: lastPage,
        per_page: Number(meta.per_page) || 20,
        total: Number(meta.total) || 0,
      },
    };
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return { products: [], meta: { current_page: 1, last_page: 1, per_page: 20, total: 0 } };
    throw error;
  }
});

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
  return burstAsync(`physical-product:${key}`, async () => {
    try {
      return await serverFetch(apiPaths.physicalProduct(key));
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) return null;
      throw error;
    }
  });
});

export const loadPhysicalProductComments = cache(async function loadPhysicalProductComments(slug) {
  return serverFetch(apiPaths.physicalProductComments(decodeSlug(slug)));
});

export const loadPhysicalProductRelated = cache(async function loadPhysicalProductRelated(slug) {
  try {
    const rows = await serverFetch(apiPaths.physicalProductRelated(decodeSlug(slug)));
    return Array.isArray(rows) ? rows : [];
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) return [];
    throw error;
  }
});
