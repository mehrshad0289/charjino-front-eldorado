"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { isHotjarAllowedPath } from "@/lib/hotjar";
import { contentsquareTagId } from "@/lib/tracking-ids";

export function HotjarAnalytics() {
  const pathname = usePathname() ?? "/";
  const tagId = contentsquareTagId();

  if (process.env.NODE_ENV !== "production" || !tagId) {
    return null;
  }

  if (!isHotjarAllowedPath(pathname)) {
    return null;
  }

  return <Script id="contentsquare-uxa" src={`https://t.contentsquare.net/uxa/${tagId}.js`} strategy="lazyOnload" />;
}
