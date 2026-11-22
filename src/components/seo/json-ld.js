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

export default function JsonLd({ data }) {
  if (!data) return null;
  const payload = Array.isArray(data) ? data.filter(Boolean) : data;
  if (Array.isArray(payload) && payload.length === 0) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(stripForbidden(payload)).replace(/</g, "\\u003c") }}
    />
  );
}
