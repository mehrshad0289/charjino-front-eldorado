const FORBIDDEN_KEYS = new Set(["aggregateRating", "review", "reviews"]);

function stripForbidden(value) {
  if (Array.isArray(value)) return value.map(stripForbidden);
  if (value && typeof value === "object") {
    const next = {};
    for (const [key, nested] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(key)) continue;
      next[key] = stripForbidden(nested);
    }
    return next;
  }
  return value;
}

function isRenderableJsonLd(data) {
  if (!data) return false;
  if (data["@type"] === "Product" && !data.offers) return false;
  return true;
}

export default function JsonLd({ data }) {
  if (!data) return null;
  const stripped = stripForbidden(Array.isArray(data) ? data.filter(Boolean) : data);
  const payload = Array.isArray(stripped) ? stripped.filter(isRenderableJsonLd) : stripped;
  if (!payload || (Array.isArray(payload) && payload.length === 0) || !isRenderableJsonLd(payload)) {
    return null;
  }
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(payload).replace(/</g, "\\u003c") }}
    />
  );
}
