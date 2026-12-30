import { cookies } from "next/headers";
import { AUTH_COOKIE_BASE_OPTIONS } from "@/lib/auth-cookie-options";
import { OTP_DEVICE_COOKIE, OTP_DEVICE_MAX_AGE } from "@/lib/constants";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isOtpDeviceId(value) {
  return typeof value === "string" && UUID_RE.test(value.trim());
}

export async function resolveOtpDeviceId(clientId) {
  const store = await cookies();
  const fromCookie = store.get(OTP_DEVICE_COOKIE)?.value;
  const id = isOtpDeviceId(fromCookie)
    ? fromCookie.trim().toLowerCase()
    : isOtpDeviceId(clientId)
      ? clientId.trim().toLowerCase()
      : crypto.randomUUID();

  store.set(OTP_DEVICE_COOKIE, id, {
    ...AUTH_COOKIE_BASE_OPTIONS,
    maxAge: OTP_DEVICE_MAX_AGE,
  });

  return id;
}
