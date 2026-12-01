import { APP_NAME, DEFAULT_DESCRIPTION, SITE_URL } from "@/lib/site";

export async function GET() {
  const body = `# ${APP_NAME}

${DEFAULT_DESCRIPTION}

- ${SITE_URL}/
- ${SITE_URL}/shop/gift-cards
- ${SITE_URL}/shop/top-ups
- ${SITE_URL}/shop/accounts
- ${SITE_URL}/shop/currency
- ${SITE_URL}/blog
- ${SITE_URL}/sitemap.xml
`;
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
