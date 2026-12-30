import { Suspense } from "react";
import localFont from "next/font/local";
import ShopChrome from "../components/eldorado/ShopChrome";
import OtpDeviceBootstrap from "../components/eldorado/OtpDeviceBootstrap";
import NavProgress from "../components/eldorado/NavProgress";
import "./globals.css";
import JsonLd from "../components/seo/json-ld";
import { GoogleAnalytics } from "../components/seo/google-analytics";
import { HotjarAnalytics } from "../components/seo/hotjar";
import { organizationJsonLd, websiteJsonLd } from "../lib/json-ld";
import { rootMetadata, rootViewport } from "../lib/seo";

const lato = localFont({
  src: [
    { path: "./fonts/Lato-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Lato-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/Lato-Black.woff2", weight: "900", style: "normal" },
  ],
  variable: "--font-lato",
  display: "swap",
});

export const viewport = rootViewport;
export const metadata = rootMetadata();

export default function RootLayout({ children }) {
  return (
    /* next/font variable on <html> (not body): Tailwind v4 resolves the
       @theme --font-sans value at :root, so --font-lato must exist there —
       on body it resolved empty and every page silently fell back to the
       system font stack (found via the /blog session-12 font trace). */
    <html lang="fa" dir="rtl" className={`${lato.variable} light-theme`} suppressHydrationWarning>
      <head>
        <link rel="preload" href="/fonts/YekanBakh-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-page font-sans text-ink antialiased" suppressHydrationWarning>
        <JsonLd data={organizationJsonLd()} />
        <JsonLd data={websiteJsonLd()} />
        <OtpDeviceBootstrap />
        <ShopChrome />
        <Suspense fallback={null}>
          <NavProgress />
        </Suspense>
        {children}
        <GoogleAnalytics />
        <HotjarAnalytics />
      </body>
    </html>
  );
}
