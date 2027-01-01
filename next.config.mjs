function storageOrigin() {
  const hosted = Boolean(
    process.env.VERCEL ||
      process.env.VERCEL_ENV ||
      process.env.VERCEL_URL ||
      process.env.NODE_ENV === "production",
  );
  const fallback = hosted ? "https://api.charjino.ir/api" : "http://127.0.0.1:3000/api";
  const api = (process.env.BACKEND_URL || fallback)
    .replace(/\/+$/, "")
    .replace("://localhost", "://127.0.0.1");
  return api.replace(/\/api$/i, "") || (hosted ? "https://api.charjino.ir" : "http://127.0.0.1:3000");
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self' https://gateway.zibal.ir",
      "frame-ancestors 'self'",
      "object-src 'none'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://t.contentsquare.net",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https:",
      "font-src 'self' data:",
      "connect-src 'self' https://api.charjino.ir https://www.google-analytics.com https://analytics.google.com https://region1.google-analytics.com https://www.googletagmanager.com https://www.googleapis.com https://t.contentsquare.net https://*.contentsquare.net https://*.contentsquare.com",
      "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://trustseal.enamad.ir https://gateway.zibal.ir",
    ].join("; "),
  },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  compress: false,
  allowedDevOrigins: ["127.0.0.1"],
  experimental: {
    serverActions: {
      bodySizeLimit: "20mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86400,
    remotePatterns: [
      { protocol: "https", hostname: "api.charjino.ir", pathname: "/storage/**" },
      { protocol: "http", hostname: "127.0.0.1", port: "3000", pathname: "/storage/**" },
      { protocol: "http", hostname: "localhost", port: "3000", pathname: "/storage/**" },
      { protocol: "https", hostname: "storage.googleapis.com" },
      { protocol: "https", hostname: "charjino.ir", pathname: "/storage/**" },
      { protocol: "https", hostname: "www.charjino.ir", pathname: "/storage/**" },
    ],
  },
  async redirects() {
    return [
      { source: "/invoices", destination: "/dashboard/orders/purchased", permanent: false },
      { source: "/invoices/:number", destination: "/dashboard/orders/purchased/:number", permanent: false },
      { source: "/profile/orders", destination: "/dashboard/orders/purchased", permanent: false },
      { source: "/profile/orders/:number", destination: "/dashboard/orders/purchased/:number", permanent: false },
      { source: "/bug-bounty", destination: "/contact-us", permanent: true },
      { source: "/terms", destination: "/terms-of-service", permanent: true },
      { source: "/market/terms", destination: "/terms-of-service", permanent: true },
      { source: "/market/buyer-terms", destination: "/terms-of-service", permanent: true },
      { source: "/market/seller-terms", destination: "/support/articles/8408997-seller-rules", permanent: true },
      { source: "/efootball-accounts", destination: "/shop/accounts/e-football-accounts", permanent: true },
      { source: "/efootball-accounts/:path*", destination: "/shop/accounts/e-football-accounts", permanent: true },
      { source: "/roblox-accounts-for-sale", destination: "/shop/accounts/roblox", permanent: true },
      { source: "/roblox-items", destination: "/shop/items/roblox", permanent: true },
      { source: "/roblox-gift-card", destination: "/gift-card/roblox", permanent: true },
      { source: "/xbox-gift-card", destination: "/gift-card/xbox", permanent: true },
      { source: "/amazon-prime", destination: "/gift-card/amazon-prime", permanent: true },
      { source: "/roblox-boosting", destination: "/shop/currency/roblox", permanent: true },
      { source: "/shop/top-ups/roblox", destination: "/shop/currency/roblox", permanent: true },
      { source: "/buy-robux", destination: "/shop/currency/roblox", permanent: true },
      { source: "/top-up-roblox", destination: "/shop/currency/roblox", permanent: true },
      { source: "/shop/currency/roblox-currency", destination: "/shop/currency/roblox", permanent: true },
      { source: "/shop/items/roblox-items", destination: "/shop/items", permanent: true },
      { source: "/shop/accounts/efootball", destination: "/shop/accounts/e-football-accounts", permanent: true },
      { source: "/shop/accounts/efootball-accounts", destination: "/shop/accounts/e-football-accounts", permanent: true },
      { source: "/valorant-accounts", destination: "/shop/accounts/valorant-accounts", permanent: true },
      { source: "/valorant-accounts/:path*", destination: "/shop/accounts/valorant-accounts", permanent: true },
      { source: "/fortnite-vbucks", destination: "/shop/top-ups/fortnite", permanent: true },
      { source: "/fortnite-vbucks/:path*", destination: "/shop/top-ups/fortnite", permanent: true },
      { source: "/razer-gold", destination: "/gift-card/razer-gold", permanent: true },
      { source: "/razer-gold/:path*", destination: "/gift-card/razer-gold", permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/blog/sitemap.xml", destination: "/sitemaps/blog" },
        { source: "/sitemap-variants.xml", destination: "/sitemaps/variants" },
        { source: "/sitemap-variants-:chunk.xml", destination: "/sitemaps/variants-:chunk" },
        { source: "/sitemap/:id.xml", destination: "/sitemaps/:id" },
        { source: "/blog/share/:file", destination: "/icons/blog/:file" },
        { source: "/blog/icon-faq-open-close.svg", destination: "/icons/blog/icon-faq-open-close.svg" },
      ],
      afterFiles: [
        {
          source: "/storage/:path*",
          destination: `${storageOrigin()}/storage/:path*`,
        },
      ],
    };
  },
  async headers() {
    const noIndexFollow = [{ key: "X-Robots-Tag", value: "noindex, follow" }];
    const noIndexNoFollow = [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/pagelist", headers: noIndexFollow },
      { source: "/pagelist/:path*", headers: noIndexFollow },
      { source: "/list", headers: noIndexNoFollow },
      { source: "/wp-json/:path*", headers: noIndexNoFollow },
      { source: "/sell", headers: noIndexFollow },
      { source: "/verify/:path*", headers: noIndexFollow },
      { source: "/coming-soon", headers: noIndexFollow },
      { source: "/dsa", headers: noIndexFollow },
      { source: "/pay/test", headers: noIndexNoFollow },
      { source: "/login", headers: noIndexNoFollow },
      { source: "/dashboard/:path*", headers: noIndexNoFollow },
      { source: "/checkout", headers: noIndexNoFollow },
      { source: "/checkout/:path*", headers: noIndexNoFollow },
      { source: "/orders", headers: noIndexNoFollow },
      { source: "/orders/:path*", headers: noIndexNoFollow },
      { source: "/payments/:path*", headers: noIndexNoFollow },
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/image/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/illustrations/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/icons/blog/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/home/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source:
          "/:file(favicon.ico|favicon-16x16.png|favicon-32x32.png|apple-touch-icon.png|icon-192.png|icon-512.png|icon-maskable-512.png|og-image.png|twitter-image.png|site.webmanifest)",
        headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }],
      },
    ];
  },
};

export default nextConfig;
