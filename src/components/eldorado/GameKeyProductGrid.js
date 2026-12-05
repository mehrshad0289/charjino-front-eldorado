import Link from "next/link";
import { productHref } from "../../lib/format-toman";

export default function GameKeyProductGrid({ items, eagerCount = 0 }) {
  const rows = Array.isArray(items) ? items : [];
  if (!rows.length) return null;
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {rows.map((item, index) => {
        const href = item.href || productHref(item.handle);
        const eager = index < eagerCount;
        return (
          <li key={item.handle || href}>
            <Link href={href} className="flex items-center gap-3 rounded-xl bg-white p-3">
              {item.img ? (
                <img
                  src={item.img}
                  alt={item.name || ""}
                  width={56}
                  height={56}
                  loading={eager ? "eager" : "lazy"}
                  fetchPriority={index === 0 && eager ? "high" : "auto"}
                  className="h-14 w-14 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <span className="h-14 w-14 shrink-0 rounded-lg bg-badgebg" />
              )}
              <span className="min-w-0">
                <span className="block truncate font-bold" dir="auto">
                  {item.name}
                </span>
                {item.price ? <span className="mt-1 block text-[14px] text-graytext">{item.price}</span> : null}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
