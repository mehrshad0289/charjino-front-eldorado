import { cache } from "react";
import { apiPaths } from "./api-paths";
import { burstAsync } from "./request-burst";
import { serverFetch } from "./server-fetcher";

/** One GET /catalog/products/{handle} per navigation; metadata + page share this. */
export const loadCatalogProduct = cache(async function loadCatalogProduct(handle) {
  const key = String(handle || "").trim();
  return burstAsync(`catalog-product:${key}`, () => serverFetch(apiPaths.catalogProduct(key)));
});
