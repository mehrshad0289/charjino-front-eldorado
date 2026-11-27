import { redirectLegacyMarketGame } from "@/lib/market-game-legacy-redirect";

export const instant = false;

export async function GET(request, context) {
  const { id } = await context.params;
  return redirectLegacyMarketGame(request, id);
}

export async function HEAD(request, context) {
  return GET(request, context);
}
