import { OTP_DEVICE_STORAGE_KEY } from "@/lib/constants";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function readOtpDeviceId() {
  if (typeof window === "undefined") return "";
  try {
    const existing = window.localStorage.getItem(OTP_DEVICE_STORAGE_KEY);
    if (typeof existing === "string" && UUID_RE.test(existing.trim())) {
      return existing.trim().toLowerCase();
    }
    const id = crypto.randomUUID();
    window.localStorage.setItem(OTP_DEVICE_STORAGE_KEY, id);
    return id;
  } catch {
    return "";
  }
}
