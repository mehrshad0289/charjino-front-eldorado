"use client";

import ShopNoResults from "../components/eldorado/ShopNoResults";

export default function GlobalError({ reset }) {
  return (
    <html lang="fa" dir="rtl" className="light-theme">
      <body className="min-h-screen bg-page font-sans text-ink antialiased">
        <main className="mx-auto flex min-h-[50vh] max-w-[682px] flex-col items-center justify-center px-4 py-24 text-center">
          <ShopNoResults title="خطا" text="درخواست انجام نشد. دوباره تلاش کن." />
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 inline-flex h-[42px] min-w-[70px] items-center justify-center rounded-lg bg-brand px-4 text-sm font-bold text-ink hover:bg-brand-deep"
          >
            تلاش مجدد
          </button>
        </main>
      </body>
    </html>
  );
}
