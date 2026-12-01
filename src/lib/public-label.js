export function cleanPublicLabel(value) {
  if (value == null) return "";
  return String(value)
    .trim()
    .replace(/\s*\([^)]*(?:حفظ|اصلاح|غلط\s*تایپی)[^)]*\)/giu, "")
    .replace(/\s*[—–]\s*(?:نام فارسی ثبت‌شدهٔ|اصلاح|حفظ|مطابق الگوی).*$/u, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}
