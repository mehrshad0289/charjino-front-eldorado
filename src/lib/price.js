import { onlyDigits } from "./fa-digits";

const MAX_PRICE_DIGITS = 12;

export function sanitizePriceInput(value) {
  const digits = onlyDigits(String(value ?? "")).slice(0, MAX_PRICE_DIGITS);
  return digits.replace(/^0+(?=\d)/, "");
}

export function formatTomanNumber(value) {
  const normalized = sanitizePriceInput(value);
  return normalized ? Number(normalized).toLocaleString("fa-IR") : "";
}

export function tomanPrice(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value > 0 ? Math.round(value) : 0;
  }
  if (typeof value === "string") {
    const digits = onlyDigits(value);
    if (!digits) return 0;
    const amount = Number(digits);
    return Number.isFinite(amount) && amount > 0 ? Math.round(amount) : 0;
  }
  return 0;
}

/** API storefront prices are Toman. Google Product snippets need ISO 4217 IRR (rial = toman × 10). */
export function irrFromToman(toman) {
  const amount = tomanPrice(toman);
  return amount > 0 ? amount * 10 : 0;
}

export function formatTomanInWords(value) {
  const normalized = sanitizePriceInput(value);
  if (!normalized) return "";

  const amount = Number(normalized);
  if (!Number.isFinite(amount)) return "";
  if (amount === 0) return "۰ تومان";

  const groups = [
    { value: Math.floor(amount / 1_000_000_000), label: "میلیارد" },
    { value: Math.floor((amount % 1_000_000_000) / 1_000_000), label: "میلیون" },
    { value: Math.floor((amount % 1_000_000) / 1_000), label: "هزار" },
    { value: amount % 1_000, label: "" },
  ].filter((group) => group.value > 0);

  return `${groups
    .map((group) =>
      group.label
        ? `${group.value.toLocaleString("fa-IR")} ${group.label}`
        : group.value.toLocaleString("fa-IR"),
    )
    .join(" و ")} تومان`;
}
