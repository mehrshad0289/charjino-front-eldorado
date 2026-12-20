"use client";

import { useEffect, useState } from "react";
import { addPhysicalWishlist, removePhysicalWishlist } from "../../actions/physical.actions";

function HeartIcon({ filled }) {
  if (filled) {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M13.641 5.627a4.44 4.44 0 0 1 4.77.935c.408.4.732.877.953 1.402a4.27 4.27 0 0 1 0 3.315 4.3 4.3 0 0 1-.953 1.402l-5.92 5.818a.7.7 0 0 1-.982 0l-5.92-5.818A4.3 4.3 0 0 1 4.3 9.62c0-1.15.465-2.25 1.289-3.06a4.42 4.42 0 0 1 3.096-1.26c1.159 0 2.272.452 3.096 1.26l.219.216.22-.215a4.4 4.4 0 0 1 1.421-.935"
          clipRule="evenodd"
        />
      </svg>
    );
  }
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M13.641 5.627a4.44 4.44 0 0 1 3.348 0 4.4 4.4 0 0 1 1.422.935c.408.4.732.877.953 1.402a4.27 4.27 0 0 1 0 3.315 4.3 4.3 0 0 1-.953 1.402l-5.92 5.818a.7.7 0 0 1-.982 0l-5.92-5.818A4.3 4.3 0 0 1 4.3 9.62c0-1.15.465-2.25 1.289-3.06a4.42 4.42 0 0 1 3.096-1.26c1.159 0 2.272.452 3.096 1.26l.219.216.22-.215a4.4 4.4 0 0 1 1.421-.935M15.315 6.7a3 3 0 0 0-1.146.224 3 3 0 0 0-.968.636l-.71.698a.7.7 0 0 1-.982 0l-.71-.698a3.02 3.02 0 0 0-2.114-.86c-.796 0-1.556.311-2.115.86a2.9 2.9 0 0 0-.87 2.061c0 .771.311 1.513.87 2.061L12 17.02l5.43-5.337a2.9 2.9 0 0 0 .645-.947 2.87 2.87 0 0 0-.645-3.175 3 3 0 0 0-.969-.636 3 3 0 0 0-1.146-.224"
        clipRule="evenodd"
      />
    </svg>
  );
}

export default function PhysicalWishlistButton({ slug, wished: initialWished = false, nextPath }) {
  const [wished, setWished] = useState(Boolean(initialWished));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setWished(Boolean(initialWished));
  }, [initialWished]);

  async function onToggle() {
    if (busy) return;
    setBusy(true);
    const result = wished ? await removePhysicalWishlist(slug) : await addPhysicalWishlist(slug);
    if (result?.unauthorized) {
      window.location.href = `/login?next=${encodeURIComponent(nextPath || "/physical")}`;
      return;
    }
    setBusy(false);
    if (!result?.ok) return;
    setWished(Boolean(result.wished));
  }

  return (
    <button
      type="button"
      disabled={busy}
      aria-pressed={wished}
      aria-label={wished ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"}
      className={`mt-1 disabled:opacity-50 ${wished ? "text-red-500" : "text-ink"}`}
      onClick={() => void onToggle()}
    >
      <HeartIcon filled={wished} />
    </button>
  );
}
