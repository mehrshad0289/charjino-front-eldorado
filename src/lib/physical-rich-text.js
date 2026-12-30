function asText(value) {
  return String(value || "").replace(/\r\n/g, "\n");
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const ALLOWED_TAG =
  /^(?:p|br|b|strong|i|em|u|ul|ol|li|h[1-6]|div|span|a|table|thead|tbody|tr|th|td|details|summary|nav)$/i;

function looksLikeHtml(value) {
  return /<\/?(?:p|br|b|strong|i|em|u|ul|ol|li|h[1-6]|div|span|a|table|thead|tbody|tr|th|td|details|summary|nav)\b/i.test(
    value,
  );
}

function safeHref(raw) {
  const url = String(raw || "").trim();
  if (!url) return "";
  if (url.startsWith("#") || url.startsWith("/")) return url;
  if (/^https:\/\/(?:www\.)?charjino\.ir(?:\/|$)/i.test(url)) return url;
  return "";
}

function sanitizeOpenTag(tagName, raw) {
  const name = tagName.toLowerCase();
  if (name === "br") return "<br>";
  if (name === "a") {
    const hrefMatch = raw.match(/\bhref\s*=\s*(["'])([\s\S]*?)\1/i);
    const href = safeHref(hrefMatch ? hrefMatch[2] : "");
    if (!href) return "<span>";
    return `<a href="${escapeHtml(href)}">`;
  }
  const classMatch = raw.match(/\bclass\s*=\s*(["'])([\s\S]*?)\1/i);
  const idMatch = raw.match(/\bid\s*=\s*(["'])([\s\S]*?)\1/i);
  let out = `<${name}`;
  if (idMatch && /^[A-Za-z][\w:-]*$/.test(idMatch[2])) {
    out += ` id="${idMatch[2]}"`;
  }
  if (classMatch) {
    const cls = classMatch[2]
      .split(/\s+/)
      .filter((item) => /^[a-z][a-z0-9_-]*$/i.test(item))
      .join(" ");
    if (cls) out += ` class="${cls}"`;
  }
  out += ">";
  return out;
}

function sanitizeHtml(value) {
  const stripped = String(value)
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");

  return stripped.replace(/<\/?([a-z][a-z0-9]*)\b[^>]*>/gi, (full, name) => {
    if (!ALLOWED_TAG.test(name)) return "";
    if (full.startsWith("</")) {
      if (name.toLowerCase() === "a") return "</a>";
      return `</${name.toLowerCase()}>`;
    }
    return sanitizeOpenTag(name, full);
  });
}

function markdownBold(value) {
  return escapeHtml(value).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
}

export function physicalRichHtml(value) {
  const text = asText(value);
  if (!text.trim()) return "";
  if (looksLikeHtml(text)) return sanitizeHtml(text);
  return markdownBold(text);
}
