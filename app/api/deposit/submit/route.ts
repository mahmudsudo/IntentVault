import { NextRequest, NextResponse } from "next/server";

const BASE = process.env.ONECLICK_BASE_URL ?? "https://1click.chaindefuser.com";

export async function POST(request: NextRequest) {
  let body: Record<string,unknown>;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
  const { depositAddress, memo, txHash } = body;
  if (typeof depositAddress !== "string" || !depositAddress || depositAddress.length > 256 ||
      typeof txHash !== "string" || !/^[A-Za-z0-9._:-]{16,256}$/.test(txHash) ||
      (memo !== undefined && memo !== null && (typeof memo !== "string" || memo.length > 256))) {
    return NextResponse.json({ error: "A deposit address and valid origin-chain transaction hash are required." }, { status: 400 });
  }
  const headers: Record<string,string> = { "Content-Type": "application/json" };
  if (process.env.ONECLICK_API_KEY) headers["X-API-Key"] = process.env.ONECLICK_API_KEY;
  if (process.env.ONECLICK_JWT) headers.Authorization = `Bearer ${process.env.ONECLICK_JWT}`;
  try {
    const response = await fetch(`${BASE}/v0/deposit/submit`, {
      method: "POST", headers,
      body: JSON.stringify({ depositAddress, ...(memo ? { memo } : {}), txHash }),
      cache: "no-store", signal: AbortSignal.timeout(10_000),
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) return NextResponse.json({ error: "1Click did not accept the deposit notification.", details: payload }, { status: 502 });
    return NextResponse.json({ submitted: true, result: payload });
  } catch {
    return NextResponse.json({ error: "Could not notify 1Click about the deposit." }, { status: 502 });
  }
}
