"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { postPhysicalProductComment } from "../../actions/physical.actions";
import { toFaDigits } from "../../lib/fa-digits";

const FIELD =
  "h-[42px] w-full rounded-lg border-2 border-inputgray bg-inputgray px-3 text-[14px] outline-none placeholder:text-filtertext focus:border-focusblue focus:bg-white";
const AREA =
  "min-h-[84px] w-full rounded-lg border-2 border-inputgray bg-inputgray px-3 py-2 text-[14px] outline-none placeholder:text-filtertext focus:border-focusblue focus:bg-white";
const DARK_BTN =
  "block w-full rounded-lg bg-darkbtn py-3 text-center text-[16px] font-bold leading-[24px] text-white disabled:opacity-60";

export default function PhysicalCommentForm({ slug, nextPath }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(event) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const text = String(form.text?.value || "").trim();
    const rate = Number(form.rate?.value);
    setBusy(true);
    setError("");
    setMessage("");
    const result = await postPhysicalProductComment(slug, { text, rate });
    if (result?.unauthorized) {
      window.location.href = `/login?next=${encodeURIComponent(nextPath || "/physical")}`;
      return;
    }
    setBusy(false);
    if (!result?.ok) {
      setError(result?.message || "ثبت نظر انجام نشد.");
      return;
    }
    form.reset();
    setMessage(result.message || "نظر بعد از تأیید دیده می‌شود.");
    router.refresh();
  }

  return (
    <form className="space-y-3 text-start" onSubmit={onSubmit}>
      <p className="text-[14px] leading-[21px] text-graytext">نظر بعد از تأیید دیده می‌شود.</p>
      <label className="block">
        <span className="mb-1 block font-bold text-nav">امتیاز</span>
        <select name="rate" defaultValue="5" disabled={busy} className={FIELD} aria-label="امتیاز">
          {[0, 1, 2, 3, 4, 5].map((value) => (
            <option key={value} value={value}>
              {toFaDigits(value)}
            </option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="mb-1 block font-bold text-nav">نظر</span>
        <textarea
          name="text"
          rows={4}
          minLength={5}
          maxLength={7000}
          required
          disabled={busy}
          placeholder="نظر خود را بنویسید"
          className={AREA}
        />
      </label>
      <button type="submit" disabled={busy} className={DARK_BTN} aria-label="ثبت نظر">
        ثبت نظر
      </button>
      {error ? <p className="text-sm text-graytext">{error}</p> : null}
      {message ? <p className="text-sm text-graytext">{message}</p> : null}
    </form>
  );
}
