/* Server-only merge of the lightweight index + article bodies.
   Import from /support/articles pages. Do not import from Header/Footer/home shop. */

import { flattenCollections } from "./helpIndex";
import { HELP_ARTICLES } from "./helpArticles";

export function getArticle(slug) {
  const extra = HELP_ARTICLES[slug];
  for (const col of flattenCollections()) {
    const found = (col.articles || []).find((a) => a.slug === slug);
    if (found) {
      return {
        ...found,
        collection: col.slug,
        collectionTitle: col.title,
        description: extra?.description || found.summary,
        updated: extra?.updated || "",
        body: extra?.body || (found.summary ? [{ type: "p", text: found.summary }] : []),
      };
    }
  }
  if (extra) return { slug, href: `/support/articles/${slug}`, ...extra };
  return null;
}
