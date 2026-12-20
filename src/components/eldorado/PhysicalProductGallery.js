"use client";

export default function PhysicalProductGallery({ images, title, variant = "desktop" }) {
  const rows = Array.isArray(images) ? images.filter((row) => row?.url) : [];
  const alt = title || "";

  if (variant === "mobile") {
    if (!rows.length) {
      return <div className="mb-2 h-[280px] w-full bg-white lg:hidden" />;
    }
    return (
      <section className="w-full bg-white lg:hidden">
        <div className="flex snap-x snap-mandatory overflow-x-auto">
          {rows.map((row) => (
            <div key={row.url} className="flex w-full shrink-0 snap-center items-center justify-center bg-white px-6 py-4">
              <img alt={alt} src={row.url} className="h-auto max-h-[360px] w-full object-contain object-center" />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (!rows.length) {
    return (
      <section className="hidden h-full bg-white lg:block lg:w-[65%] lg:pe-10">
        <div className="h-[480px] w-full bg-white" />
      </section>
    );
  }

  return (
    <section className="hidden h-full bg-white lg:block lg:w-[65%] lg:pe-10">
      <div className="flex w-full flex-wrap">
        {rows.map((row) => (
          <div
            key={row.url}
            className={`mb-2 ms-auto flex w-full items-center justify-center bg-white ${
              rows.length > 1 ? "lg:w-[calc(50%-8px)]" : "lg:w-[calc(50%-8px)]"
            }`}
          >
            <img alt={alt} src={row.url} className="mb-2 h-auto w-full object-contain object-center" />
          </div>
        ))}
      </div>
    </section>
  );
}
