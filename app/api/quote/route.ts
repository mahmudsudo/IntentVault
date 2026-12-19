import { NextRequest, NextResponse } from "next/server";

const BASE = process.env.ONECLICK_BASE_URL ?? "https://1click.chaindefuser.com";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const required = ["originAsset", "destinationAsset", "amount", "recipient", "refundTo"];
  for (const field of required) {
    if (typeof body[field] !== "string" || !body[field].trim()) {
      return NextResponse.json({ error: `Missing ${field}` }, { status: 400 });
    }
  }
  if (!/^\d+$/.test(body.amount) || BigInt(body.amount) <= 0n) {
    return NextResponse.json({ error: "Amount must be a positive integer in the token's smallest unit." }, { status: 400 });
  }
  const slippage = Number(body.slippageTolerance ?? 100);
  if (!Number.isInteger(slippage) || slippage < 0 || slippage > 500) {
    return NextResponse.json({ error: "Slippage must be between 0 and 500 basis points." }, { status: 400 });
  }
  if (body.originAsset === body.destinationAsset) {
    return NextResponse.json({ error: "Choose two different assets." }, { status: 400 });
  }

  const quoteRequest = {
    dry: true,
    swapType: "EXACT_INPUT",
    originAsset: body.originAsset,
    destinationAsset: body.destinationAsset,
    amount: body.amount,
    recipient: body.recipient,
    recipientType: "DESTINATION_CHAIN",
    refundTo: body.refundTo,
    refundType: "ORIGIN_CHAIN",
    slippageTolerance: slippage,
    confidentiality: "basic",
    deadline: new Date(Date.now() + 8 * 60 * 1000).toISOString(),
  };

  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.ONECLICK_API_KEY) headers["X-API-Key"] = process.env.ONECLICK_API_KEY;
  const response = await fetch(`${BASE}/v0/quote`, {
    method: "POST", headers, body: JSON.stringify(quoteRequest), cache: "no-store",
  });
  const payload = await response.json();
  if (!response.ok) {
    return NextResponse.json({ error: payload.message ?? "Quote request failed", details: payload }, { status: response.status });
  }
  return NextResponse.json({
    quote: payload,
    safety: {
      dryRun: true,
      confidentiality: "basic",
      executionStarted: false,
      warning: "Preview only. No funds have moved. Review the quote and authorize a separate transaction flow before depositing.",
    },
  });
}
