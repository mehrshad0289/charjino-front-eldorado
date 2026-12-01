export default function CrawlerLinkList({ items, label }) {
  const rows = (Array.isArray(items) ? items : [])
    .filter((row) => row?.href && row?.title)
    .slice(0, 20);
  if (!rows.length) return null;
  return (
    <nav className="sr-only" aria-label={label || "پیوندها"}>
      <ul>
        {rows.map((row) => (
          <li key={row.href}>
            <a href={row.href}>{row.title}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
