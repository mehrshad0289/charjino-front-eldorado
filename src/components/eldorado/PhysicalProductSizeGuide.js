"use client";

import { useState } from "react";

export default function PhysicalProductSizeGuide({ image }) {
  const src = String(image || "").trim();
  const [open, setOpen] = useState(false);
  if (!src) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-4 text-sm font-semibold underline underline-offset-4"
      >
        راهنمای سایز
      </button>
      {open ? (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-label="راهنمای سایز"
          onClick={() => setOpen(false)}
        >
          <img
            alt="راهنمای سایز"
            src={src}
            className="max-h-[90vh] max-w-full"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      ) : null}
    </>
  );
}
