"use client";

import { useEffect, useLayoutEffect } from "react";
import { usePathname } from "next/navigation";
import HeaderBar from "./HeaderBar";
import PhysicalCartModal from "./PhysicalCartModal";

function isLoginPath(pathname) {
  return pathname === "/login" || Boolean(pathname?.startsWith("/login/"));
}

function hideShopHeader(pathname) {
  if (!pathname) return false;
  if (isLoginPath(pathname)) return true;
  if (pathname === "/checkout" || pathname.startsWith("/checkout/")) return true;
  if (pathname === "/physical/checkout" || pathname.startsWith("/physical/checkout/")) return true;
  if (pathname === "/blog" || pathname.startsWith("/blog/")) return true;
  if (pathname === "/support" || pathname.startsWith("/support/")) return true;
  return false;
}

function unlockLoginScroll() {
  const html = document.documentElement;
  html.classList.remove("login-lock");
  html.style.removeProperty("overflow");
  html.style.removeProperty("height");
  document.body.style.removeProperty("overflow");
  document.body.style.removeProperty("height");
}

function LoginScrollLock() {
  const pathname = usePathname();
  const locked = isLoginPath(pathname);

  useEffect(() => {
    const html = document.documentElement;
    html.classList.toggle("login-lock", locked);
    if (!locked) unlockLoginScroll();
    return () => unlockLoginScroll();
  }, [locked]);

  return null;
}

/* Sibling of the page slot (not a wrapper) so Cache Components Activity
   does not hide/remount the header or re-run its session effect on
   dashboard switches. */
function HomePromoClass() {
  const pathname = usePathname();
  const onHome = pathname === "/";

  useLayoutEffect(() => {
    document.documentElement.classList.toggle("shop-home-promo", onHome);
    return () => {
      document.documentElement.classList.remove("shop-home-promo");
    };
  }, [onHome]);

  return null;
}

export default function ShopChrome() {
  const pathname = usePathname();
  return (
    <>
      <LoginScrollLock />
      <HomePromoClass />
      {hideShopHeader(pathname) ? null : <HeaderBar />}
      <PhysicalCartModal />
    </>
  );
}
