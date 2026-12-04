import Script from "next/script";
import { Suspense } from "react";
import { GaPrivacy } from "./ga-privacy";
import { GA_IGNORED_REFERRERS } from "@/lib/ga-attribution";
import { GA_PRIVACY_BOOT } from "@/lib/ga-privacy-boot";
import { googleAnalyticsId } from "@/lib/tracking-ids";

export function measurementId() {
  return googleAnalyticsId();
}

export function GoogleAnalytics() {
  const gaId = measurementId();
  if (!gaId) return null;

  return (
    <>
      <Script id="charjino-ga-privacy" strategy="afterInteractive">
        {GA_PRIVACY_BOOT}
      </Script>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
      <Script id="charjino-ga" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaId}',{anonymize_ip:true,language:'fa',ignored_referrers:${JSON.stringify(GA_IGNORED_REFERRERS)}});`}
      </Script>
      <Suspense fallback={null}>
        <GaPrivacy />
      </Suspense>
    </>
  );
}
