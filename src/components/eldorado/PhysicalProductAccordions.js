"use client";

import { useState } from "react";

function Chevron({ open }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-block text-[12px] text-graytext transition-transform duration-300 ${open ? "rotate-180" : "rotate-0"}`}
    >
      ▾
    </span>
  );
}

function Accordion({ title, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="w-full">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="flex w-full items-center justify-between py-4 text-start"
        aria-expanded={open}
      >
        <span className="font-normal">{title}</span>
        <Chevron open={open} />
      </button>
      <div className={`mb-4 w-full ${open ? "" : "hidden"}`}>{children}</div>
    </div>
  );
}

export default function PhysicalProductAccordions({ description, details, guide, guideImage, guideTitle = "راهنمای خرید" }) {
  const rows = Array.isArray(details) ? details.filter((row) => row?.label && row?.value) : [];
  const text = String(description || "").trim();
  const guideText = String(guide || "").trim();
  const guideSrc = String(guideImage || "").trim();
  const hasGuide = Boolean(guideText || guideSrc);

  return (
    <section className="divide-y divide-cardborder">
      <Accordion title="توضیحات" defaultOpen>
        {text ? (
          <p className="w-full whitespace-pre-wrap break-words text-sm font-medium text-graytext">{text}</p>
        ) : (
          <p className="w-full text-sm text-graytext">توضیحی برای این محصول ثبت نشده است.</p>
        )}
      </Accordion>
      <Accordion title={guideTitle} defaultOpen={hasGuide}>
        {guideSrc ? (
          <img alt={guideTitle} src={guideSrc} className="mb-3 max-h-[360px] w-full object-contain" />
        ) : null}
        {guideText ? (
          <p className="w-full whitespace-pre-wrap break-words text-sm font-medium text-graytext">{guideText}</p>
        ) : null}
        {!hasGuide ? (
          <p className="w-full text-sm text-graytext">راهنمای خریدی برای این محصول ثبت نشده است.</p>
        ) : null}
      </Accordion>
      <Accordion title="جزییات">
        {rows.length ? (
          <ul className="space-y-2 text-sm">
            {rows.map((row) => (
              <li key={`${row.label}-${row.value}`}>
                <span className="ms-2 font-semibold md:ms-5">{row.label} :</span>
                <span dir={row.dir}>{row.value}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-graytext">جزییاتی ثبت نشده است.</p>
        )}
      </Accordion>
    </section>
  );
}
