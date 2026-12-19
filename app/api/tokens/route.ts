import { NextResponse } from "next/server";

const BASE = process.env.ONECLICK_BASE_URL ?? "https://1click.chaindefuser.com";

export async function GET() {
  try {
    const response = await fetch(`${BASE}/v0/tokens`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      return NextResponse.json({ error: "Token registry unavailable" }, { status: 502 });
    }
    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) {
      return NextResponse.json({ error: "Token provider returned an unexpected response." }, { status: 502 });
    }
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json({ error: "Token registry is temporarily unreachable." }, { status: 502 });
  }
}
