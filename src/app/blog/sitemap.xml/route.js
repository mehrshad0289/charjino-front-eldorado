import { connection } from "next/server";
import { SITEMAP_CACHE_CONTROL } from "@/lib/sitemap/config";
import { sitemapXmlForId } from "@/lib/sitemap/engine";

export const instant = false;

const EMPTY_URLSET = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>\n`;

export async function GET() {
  await connection();
  try {
    const xml = await sitemapXmlForId("blog");
    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": SITEMAP_CACHE_CONTROL,
      },
    });
  } catch (error) {
    console.error("blog sitemap failed; serving last-good copy", error);
    const xml = await sitemapXmlForId("blog").catch(() => EMPTY_URLSET);
    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, max-age=60",
      },
    });
  }
}
