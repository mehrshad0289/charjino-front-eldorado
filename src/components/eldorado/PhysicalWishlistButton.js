"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { addPhysicalWishlist, removePhysicalWishlist } from "../../actions/physical.actions";
import { FA } from "./data/faCopy";

const DARK_BTN =
  "block w-full rounded-lg bg-darkbtn py-3 text-center text-[16px] font-bold leading-[24px] text-white disabled:opacity-60";
const GHOST_BTN =
  "block w-full rounded-lg border-2 border-ink py-3 text-center text-[16px] font-bold leading-[24px] disabled:opacity-60";

export default function PhysicalWishlistButton({ slug, wished: initialWished = false, nextPath }) {
  const router = useRouter();
  const [wished, setWished] = useState(Boolean(initialWished));
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    setWished(Boolean(initialWished));
  }, [initialWished]);

  async function onToggle() {
    if (busy) return;
    setBusy(true);
    setMessage("");
    const result = wished ? await removePhysicalWishlist(slug) : await addPhysicalWishlist(slug);
    if (result?.unauthorized) {
      window.location.href = `/login?next=${encodeURIComponent(nextPath || "/physical")}`;
      return;
    }
    setBusy(false);
    if (!result?.ok) {
      setMessage(result?.message || "");
      return;
    }
    setWished(Boolean(result.wished));
    setMessage(result.message || "");
    router.refresh();
  }

  return (
    <div className="px-4 pb-4 lg:px-6">
      <button
        type="button"
        disabled={busy}
        aria-pressed={wished}
        aria-label={wished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
        className={wished ? GHOST_BTN : DARK_BTN}
        onClick={() => void onToggle()}
      >
        {wished ? "حذف از علاقه‌مندی‌ها" : `افزودن به ${FA.favorites}`}
      </button>
      {message ? <p className="mt-2 text-start text-sm text-graytext">{message}</p> : null}
    </div>
  );
}
