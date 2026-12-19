import { NextResponse } from "next/server";

const BASE = process.env.ONECLICK_BASE_URL ?? "https://1click.chaindefuser.com";

export async function GET() {
  const response = await fetch(`${BASE}/v0/tokens`, { next: { revalidate: 60 } });
  if (!response.ok) {
    return NextResponse.json({ error: "Token registry unavailable" }, { status: 502 });
  }
  return NextResponse.json(await response.json());
}
