import { connection } from "next/server";
import { NextResponse } from "next/server";
import { loadPhysicalSearchHits } from "../../../lib/physical-search";
import { ApiError } from "../../../lib/server-fetcher";

export const instant = false;

export async function GET(request) {
  await connection();
  const incoming = new URL(request.url);
  const q = (incoming.searchParams.get("q") ?? "").slice(0, 100);
  const perPage = Math.min(Math.max(Number(incoming.searchParams.get("per_page") ?? "12") || 12, 1), 30);

  try {
    const items = await loadPhysicalSearchHits(q, perPage);
    return NextResponse.json({ success: true, data: { items } });
  } catch (error) {
    if (error instanceof ApiError && error.statusCode === 404) {
      return NextResponse.json({ success: true, data: { items: [] } });
    }
    const message = error instanceof ApiError ? error.message : "اتصال به سرور برقرار نشد";
    const status = error instanceof ApiError && error.statusCode ? error.statusCode : 503;
    return NextResponse.json({ success: false, message, data: { items: [] } }, { status });
  }
}
