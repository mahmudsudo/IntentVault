import { NextRequest, NextResponse } from "next/server";

const BASE = process.env.ONECLICK_BASE_URL ?? "https://1click.chaindefuser.com";

export async function GET(request: NextRequest) {
  const depositAddress = request.nextUrl.searchParams.get("depositAddress");
  if (!depositAddress || depositAddress.length > 256) {
    return NextResponse.json({ error: "A valid deposit address and optional memo are required." }, { status: 400 });
  }
  const depositMemo = request.nextUrl.searchParams.get("depositMemo");
  if (depositMemo && depositMemo.length > 256) {
    return NextResponse.json({ error: "Deposit memo exceeds the supported length." }, { status: 400 });
  }
  const headers: Record<string,string> = {};
  if (process.env.ONECLICK_API_KEY) headers["X-API-Key"] = process.env.ONECLICK_API_KEY;
  if (process.env.ONECLICK_JWT) headers.Authorization = `Bearer ${process.env.ONECLICK_JWT}`;
  try {
    const url = new URL(`${BASE}/v0/status`);
    url.searchParams.set("depositAddress", depositAddress);
    if (depositMemo) url.searchParams.set("depositMemo", depositMemo);
    const response = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(10_000) });
    const payload = await response.json().catch(() => null);
    if (!response.ok) return NextResponse.json({ error: "Could not retrieve 1Click status.", details: payload }, { status: 502 });
    return NextResponse.json(payload);
  } catch {
    return NextResponse.json({ error: "1Click status service is temporarily unreachable." }, { status: 502 });
  }
}
