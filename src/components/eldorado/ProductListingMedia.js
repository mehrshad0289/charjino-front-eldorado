"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toFaDigits } from "../../lib/fa-digits";
import { FA } from "./data/faCopy";

function CloseIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 5l14 14M19 5 5 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="rgba(20,19,26,0.72)" />
      <path d="M10 8.5v7l6-3.5-6-3.5Z" fill="#fff" />
    </svg>
  );
}

function Chevron({ flip = false }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true" className={flip ? "rotate-180" : ""}>
      <path d="m14 6-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Tile({ item, title, className, onOpen, index }) {
  const isVideo = item.type === "video";
  const label = isVideo ? `پخش فیلم ${toFaDigits(index + 1)}` : `باز کردن عکس ${toFaDigits(index + 1)}`;
  return (
    <button
      type="button"
      onClick={() => onOpen(index)}
      aria-label={label}
      className={`relative overflow-hidden rounded-lg p-0 ${className}`}
    >
      {isVideo ? (
        <video src={item.url} muted playsInline preload="metadata" className="block size-full object-cover" />
      ) : (
        <img alt={item.alt || title} src={item.url} className="block size-full object-cover align-middle" />
      )}
      {isVideo ? (
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
          <PlayIcon />
        </span>
      ) : null}
    </button>
  );
}

function Lightbox({ items, title, index, onClose, onIndex }) {
  const labelId = useId();
  const videoRef = useRef(null);
  const current = items[index];
  const total = items.length;
  const canNav = total > 1;

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
      if (!canNav) return;
      const rtl = document.documentElement.getAttribute("dir") === "rtl";
      if (event.key === "ArrowRight") onIndex(index + (rtl ? -1 : 1));
      if (event.key === "ArrowLeft") onIndex(index + (rtl ? 1 : -1));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [canNav, index, onClose, onIndex]);

  useEffect(() => {
    return () => {
      videoRef.current?.pause();
    };
  }, [index]);

  if (!current) return null;

  return createPortal(
    <div className="fixed inset-0 z-[1100]" role="dialog" aria-modal="true" aria-labelledby={labelId}>
      <button type="button" aria-label={FA.close} className="absolute inset-0 bg-black/80" onClick={onClose} />
      <p id={labelId} className="pointer-events-none absolute inset-x-0 top-3 z-[1] mx-auto w-fit rounded-md bg-white/15 px-2 py-0.5 text-[13px] leading-5 text-white">
        {toFaDigits(index + 1)} / {toFaDigits(total)}
      </p>
      <button
        type="button"
        aria-label={FA.close}
        onClick={onClose}
        className="absolute top-2 end-2 z-[1] flex size-10 items-center justify-center rounded-full text-white"
      >
        <CloseIcon />
      </button>
      {canNav ? (
        <>
          <button
            type="button"
            aria-label="قبلی"
            onClick={() => onIndex(index - 1)}
            className="absolute start-2 top-1/2 z-[1] flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white"
          >
            <Chevron />
          </button>
          <button
            type="button"
            aria-label="بعدی"
            onClick={() => onIndex(index + 1)}
            className="absolute end-2 top-1/2 z-[1] flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white"
          >
            <Chevron flip />
          </button>
        </>
      ) : null}
      <div className="pointer-events-none relative flex h-full flex-col">
        <div className="flex min-h-0 flex-1 items-center justify-center px-14 py-16">
          {current.type === "video" ? (
            <video
              ref={videoRef}
              key={current.url}
              src={current.url}
              controls
              autoPlay
              playsInline
              className="pointer-events-auto max-h-[min(80vh,720px)] max-w-full rounded-lg bg-black"
            >
              {current.mime ? <source src={current.url} type={current.mime} /> : null}
            </video>
          ) : (
            <img
              alt={current.alt || title}
              src={current.url}
              className="max-h-[min(80vh,720px)] max-w-full object-contain"
            />
          )}
        </div>
        {canNav ? (
          <div className="pointer-events-auto flex justify-center gap-2 overflow-x-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {items.map((item, itemIndex) => (
              <button
                key={`${item.type}-${item.url}-${itemIndex}`}
                type="button"
                aria-label={item.type === "video" ? `فیلم ${toFaDigits(itemIndex + 1)}` : `عکس ${toFaDigits(itemIndex + 1)}`}
                aria-current={itemIndex === index ? "true" : undefined}
                onClick={() => onIndex(itemIndex)}
                className={`relative h-[90px] w-[120px] shrink-0 overflow-hidden rounded-sm p-0 ${
                  itemIndex === index ? "outline outline-2 outline-brand" : ""
                }`}
              >
                {item.type === "video" ? (
                  <video src={item.url} muted playsInline preload="metadata" className="block size-full object-cover" />
                ) : (
                  <img alt="" src={item.url} className="block size-full object-cover" />
                )}
              </button>
            ))}
          </div>
        ) : null}
      </div>
    </div>,
    document.body,
  );
}

export default function ProductListingMedia({ items, title, variant = "desktop" }) {
  const [openIndex, setOpenIndex] = useState(null);
  const list = Array.isArray(items) ? items : [];
  if (!list.length) return null;

  function wrapIndex(next) {
    if (!list.length) return 0;
    return (next + list.length) % list.length;
  }

  const strip =
    variant === "mobile" ? (
      <div className="flex gap-3 overflow-x-auto bg-white p-[10px]">
        {list.map((item, index) => (
          <Tile
            key={`${item.type}-${item.url}-${index}`}
            item={item}
            title={title}
            index={index}
            onOpen={setOpenIndex}
            className="h-[255px] w-[255px] shrink-0"
          />
        ))}
      </div>
    ) : (
      <div className="overflow-x-auto whitespace-nowrap">
        {list.map((item, index) => (
          <Tile
            key={`${item.type}-${item.url}-${index}`}
            item={item}
            title={title}
            index={index}
            onOpen={setOpenIndex}
            className="mx-[12px] inline-block h-[255px] w-[255px] align-middle"
          />
        ))}
      </div>
    );

  return (
    <>
      {strip}
      {openIndex != null ? (
        <Lightbox
          items={list}
          title={title}
          index={openIndex}
          onClose={() => setOpenIndex(null)}
          onIndex={(next) => setOpenIndex(wrapIndex(next))}
        />
      ) : null}
    </>
  );
}
