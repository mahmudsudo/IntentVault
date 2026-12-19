import { NextRequest, NextResponse } from "next/server";

const BASE = process.env.ONECLICK_BASE_URL ?? "https://1click.chaindefuser.com";

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const required = ["originAsset", "destinationAsset", "amount", "recipient", "refundTo"] as const;
  for (const field of required) {
    if (typeof body[field] !== "string" || !body[field].trim()) {
      return NextResponse.json({ error: `Missing or invalid ${field}` }, { status: 400 });
    }
  }
  const originAsset = body.originAsset as string;
  const destinationAsset = body.destinationAsset as string;
  const amount = body.amount as string;
  const recipient = body.recipient as string;
  const refundTo = body.refundTo as string;

  if (originAsset.length > 512 || destinationAsset.length > 512 ||
      recipient.length > 256 || refundTo.length > 256) {
    return NextResponse.json({ error: "One or more fields exceed the supported length." }, { status: 400 });
  }
  if (!/^\d+$/.test(amount) || amount.length > 78 || BigInt(amount) <= 0n) {
    return NextResponse.json({ error: "Amount must be a positive integer in the token's smallest unit." }, { status: 400 });
  }
  const slippage = Number(body.slippageTolerance ?? 100);
  if (!Number.isInteger(slippage) || slippage < 0 || slippage > 500) {
    return NextResponse.json({ error: "Slippage must be between 0 and 500 basis points." }, { status: 400 });
  }
  if (originAsset === destinationAsset) {
    return NextResponse.json({ error: "Choose two different assets." }, { status: 400 });
  }

  // Optional server-side policy. Caps are denominated in the origin asset's
  // smallest units; configure per asset to avoid comparing unlike tokens.
  let caps: Record<string, string> = {};
  try {
    const raw: unknown = JSON.parse(process.env.INTENT_ASSET_CAPS ?? "{}");
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error();
    for (const [asset, cap] of Object.entries(raw)) {
      if (!asset || typeof cap !== "string" || !/^\\d{1,78}$/.test(cap) || BigInt(cap) <= 0n) throw new Error();
      caps[asset] = cap;
    }
  } catch {
    return NextResponse.json({ error: "Server policy configuration is invalid." }, { status: 503 });
  }
  if (Object.keys(caps).length && (!Object.hasOwn(caps, originAsset) || BigInt(amount) > BigInt(caps[originAsset]))) {
    return NextResponse.json({ error: "Origin asset or amount exceeds the configured policy." }, { status: 403 });
  }

  const quoteRequest = {
    dry: true,
    swapType: "EXACT_INPUT",
    originAsset,
    destinationAsset,
    amount,
    recipient,
    recipientType: "DESTINATION_CHAIN",
    refundTo,
    refundType: "ORIGIN_CHAIN",
    slippageTolerance: slippage,
    confidentiality: "basic",
    deadline: new Date(Date.now() + 8 * 60 * 1000).toISOString(),
  };

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.ONECLICK_API_KEY) headers["X-API-Key"] = process.env.ONECLICK_API_KEY;
  try {
    const response = await fetch(`${BASE}/v0/quote`, {
      method: "POST", headers, body: JSON.stringify(quoteRequest),
      cache: "no-store", signal: AbortSignal.timeout(12_000),
    });
    const payload: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const message = payload && typeof payload === "object" && "message" in payload &&
        typeof payload.message === "string" ? payload.message : "Quote provider rejected the request.";
      return NextResponse.json({ error: message }, { status: response.status >= 400 && response.status < 600 ? response.status : 502 });
    }
    return NextResponse.json({
      quote: payload,
      safety: {
        policyMode: Object.keys(caps).length ? "asset-capped" : "uncapped-preview",
      dryRun: true,
        confidentiality: "basic",
        executionStarted: false,
        warning: "Preview only. No funds have moved. Review the quote and authorize a separate transaction flow before depositing.",
      },
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    return NextResponse.json({
      error: timedOut ? "Quote provider timed out. Please retry." : "Quote provider is temporarily unreachable.",
    }, { status: 502 });
  }
}
