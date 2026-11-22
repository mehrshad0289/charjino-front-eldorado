"use client";

import { useState } from "react";
import Link from "next/link";
import { HELP_COPY, HELP_NAV } from "./data/helpIndex";
import { ChevronGlyph, GlobeGlyph } from "./HelpCenterIcons";
import { HelpCenterSearchField } from "./HelpCenterUi";
import Logo from "./Logo";

function NavBranch({ node, activeSlug }) {
  const [open, setOpen] = useState(false);
  const hasArticles = Boolean(node.articles);

  if (hasArticles) {
    return (
      <li>
        <div className="flex items-center gap-1 rounded-lg">
          <Link href={node.href} className="block grow rounded-lg p-2 text-[14px] font-semibold leading-5">
            {node.label}
          </Link>
          <button
            type="button"
            aria-label={open ? `بستن ${node.label}` : `باز کردن ${node.label}`}
            onClick={() => setOpen((v) => !v)}
            className="me-1 flex size-7 items-center justify-center rounded-lg"
          >
            <span className={`flex size-4 ${open ? "rotate-90" : "rtl:rotate-180"}`}>
              <ChevronGlyph />
            </span>
          </button>
        </div>
        {open ? (
          <ul className="flex list-none flex-col gap-px ps-4">
            {node.articles.map((a) => (
              <li key={a.href}>
                <Link
                  href={a.href}
                  className={`block rounded-lg p-2 text-[14px] leading-[21.7px] ${
                    a.slug === activeSlug ? "text-[rgb(2,88,217)]" : "text-[rgb(89,89,89)] hover:bg-[rgb(244,244,245)]"
                  }`}
                >
                  {a.label}
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </li>
    );
  }

  return (
    <li>
      <Link
        href={node.href}
        className={`block rounded-lg p-2 text-[14px] leading-[21.7px] ${
          node.slug === activeSlug ? "text-[rgb(2,88,217)]" : "text-[rgb(89,89,89)] hover:bg-[rgb(244,244,245)]"
        }`}
      >
        {node.label}
      </Link>
    </li>
  );
}

function NavTree({ activeSlug }) {
  const [open, setOpen] = useState({});

  return (
    <ul className="flex list-none flex-col gap-[2px] px-4 pb-8 pt-6">
      {HELP_NAV.map((c) => {
        const expanded = Boolean(open[c.label]);
        return (
          <li key={c.label} className="relative isolate">
            <div className="flex items-start gap-1 rounded-lg">
              <Link
                href={c.href}
                className="flex grow basis-0 items-start gap-2 rounded-lg p-2 text-[14px] font-semibold leading-5 text-[rgb(26,26,26)] hover:bg-[rgb(244,244,245)]"
              >
                <span className="flex size-5 shrink-0 items-center justify-center">
                  <img src={c.icon} alt="" className="block size-5 object-contain" />
                </span>
                <span>{c.label}</span>
              </Link>
              <button
                type="button"
                aria-label={expanded ? `بستن ${c.label}` : `باز کردن ${c.label}`}
                onClick={() => setOpen((s) => ({ ...s, [c.label]: !s[c.label] }))}
                className="me-1 mt-1 flex size-7 shrink-0 items-center justify-center rounded-lg text-[rgb(89,89,89)]"
              >
                <span className={`flex size-4 ${expanded ? "rotate-90" : "rtl:rotate-180"}`}>
                  <ChevronGlyph />
                </span>
              </button>
            </div>
            {expanded ? (
              <ul className="flex list-none flex-col gap-px ps-7">
                {(c.children || []).map((node) => (
                  <NavBranch key={node.href || node.label} node={node} activeSlug={activeSlug} />
                ))}
              </ul>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}

export function HelpCenterHeader() {
  return (
    <header
      role="banner"
      className="fixed inset-x-0 top-0 z-50 flex h-[60px] items-center border-b-[0.8px] border-white/12 bg-black text-white"
    >
      <div className="flex w-full items-center justify-between gap-4 px-4">
        <div className="flex grow basis-0 items-center">
          <Link href="/support" aria-label={HELP_COPY.homeAria} className="flex items-center gap-3 overflow-hidden ps-2">
            <Logo color="#FFFFFF" className="block h-8 w-auto max-w-56 shrink-0" />
          </Link>
        </div>
        <div className="flex grow basis-0 items-center justify-end gap-6">
          <nav aria-label="پیوندهای مرکز راهنما" className="hidden items-center gap-6 sm:flex">
            <Link href="/" className="rounded-lg px-3 py-2 text-[14px] leading-[14px] text-white/78">
              {HELP_COPY.explore}
            </Link>
            <Link href="/contact-us" className="rounded-lg px-3 py-2 text-[14px] leading-[14px] text-white/78">
              {HELP_COPY.contact}
            </Link>
          </nav>
          <div className="flex items-center gap-1 rounded-lg px-3 py-2 text-[14px] leading-[14px] text-white/78">
            <GlobeGlyph />
            {HELP_COPY.language}
          </div>
          <HelpCenterSearchField variant="header" />
        </div>
      </div>
    </header>
  );
}

export function HelpCenterFooter() {
  return (
    <footer id="footer" className="shrink-0 bg-black px-0 py-12 text-start text-[14px] leading-[21.7px] text-[rgb(146,155,165)]">
      <div className="text-center">
        <Link href="/support" className="inline-flex no-underline" aria-label={HELP_COPY.homeAria}>
          <Logo color="#FFFFFF" className="inline-block h-8 w-auto" />
        </Link>
        <div className="mt-10">
          <ul className="mb-4 flex list-none justify-center p-0">
            <li className="mx-3 inline-block">
              <Link href="/" className="no-underline">
                {HELP_COPY.explore}
              </Link>
            </li>
            <li className="mx-3 inline-block">
              <Link href="/contact-us" className="no-underline">
                {HELP_COPY.contact}
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

export default function HelpCenterShell({ children, activeSlug, hero = null }) {
  return (
    <div className="min-h-full bg-white text-[15px] leading-[23.25px] text-[rgb(26,26,26)]">
      <HelpCenterHeader />
      <div className="h-[60px]" />
      {hero}
      <div className="grid w-full grid-cols-1 items-start gap-12 px-4 xl:grid-cols-[260px_minmax(0,1fr)]">
        <div className="self-stretch">
          <aside aria-label="فهرست راهنما" className="w-[276px] border-e-[0.8px] border-[rgba(26,26,26,0.12)] bg-white max-xl:w-full max-xl:border-e-0">
            <NavTree activeSlug={activeSlug} />
          </aside>
        </div>
        <div className="min-w-0">{children}</div>
      </div>
      <HelpCenterFooter />
    </div>
  );
}
