import { NextResponse } from "next/server";
import { absoluteUrl } from "@/lib/site";

export const instant = false;

export function GET() {
  return NextResponse.redirect(absoluteUrl("/shop/accounts"), 301);
}

export function HEAD() {
  return GET();
}
