function asRecord(value) {
  return value && typeof value === "object" ? value : {};
}

function asString(value) {
  return typeof value === "string" ? value.trim() : "";
}

export function plainGuideText(value) {
  return asString(value)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

function sectionOf(guide, type) {
  return (Array.isArray(guide?.sections) ? guide.sections : []).find((row) => asString(asRecord(row).type) === type) || null;
}

function stepLines(steps) {
  return (Array.isArray(steps) ? steps : [])
    .map((step) => plainGuideText(asRecord(step).text || asRecord(step).title))
    .filter(Boolean);
}

export function buyGuideFaqItems(guide) {
  if (!guide || typeof guide !== "object") return [];
  const items = [];
  const faq = asRecord(sectionOf(guide, "faq"));
  for (const raw of Array.isArray(faq.items) ? faq.items : []) {
    const rec = asRecord(raw);
    const q = plainGuideText(rec.q);
    const a = plainGuideText(rec.a);
    if (!q || !a) continue;
    items.push({
      q,
      paragraphs: a
        .split(/\n+/)
        .map((line) => line.trim())
        .filter(Boolean),
    });
  }

  const purchase = asRecord(sectionOf(guide, "purchase_steps"));
  const purchaseSteps = stepLines(purchase.steps);
  if (purchaseSteps.length) {
    items.push({
      q: asString(purchase.title) || "مراحل خرید چیست؟",
      intro: "روند ساده است:",
      steps: purchaseSteps,
    });
  }

  const redeem = asRecord(sectionOf(guide, "redeem"));
  for (const tab of Array.isArray(redeem.tabs) ? redeem.tabs : []) {
    const row = asRecord(tab);
    const steps = stepLines(row.steps);
    if (!steps.length) continue;
    items.push({
      q: asString(row.label) || "چطور کلید را فعال کنم؟",
      intro: "روند ساده است:",
      steps,
    });
  }

  const before = asRecord(sectionOf(guide, "before_buy"));
  const notes = (Array.isArray(before.notes) ? before.notes : [])
    .map((note) => plainGuideText(asRecord(note).text))
    .filter(Boolean);
  if (notes.length) {
    items.push({
      q: "قبل از خرید چه چیزی را باید بدانم؟",
      paragraphs: notes,
    });
  }

  return items;
}

export function buyGuideSeoBlocks(guide, fallbackTitle) {
  const rec = asRecord(guide);
  const title = asString(asRecord(rec.seo).title) || asString(rec.title) || asString(fallbackTitle);
  const blocks = [];
  const intro = plainGuideText(rec.introHtml);
  if (intro) {
    intro
      .split(/\n\s*\n/)
      .map((part) => part.trim())
      .filter(Boolean)
      .forEach((paragraph) => blocks.push({ p: paragraph }));
  }
  const summary = plainGuideText(rec.summary);
  if (summary) blocks.push({ p: summary });
  return { title, blocks };
}
