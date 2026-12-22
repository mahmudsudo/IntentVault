import { NextRequest, NextResponse } from "next/server";

const BASE = process.env.ONECLICK_BASE_URL ?? "https://1click.chaindefuser.com";
type Token = { assetId?: string; symbol?: string; blockchain?: string; decimals?: number };

function providerHeaders(json = false) {
  const headers: Record<string,string> = {};
  if (json) headers["Content-Type"] = "application/json";
  if (process.env.ONECLICK_API_KEY) headers["X-API-Key"] = process.env.ONECLICK_API_KEY;
  if (process.env.ONECLICK_JWT) headers.Authorization = `Bearer ${process.env.ONECLICK_JWT}`;
  return headers;
}

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try { body = await request.json(); }
  catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }

  const required = ["originAsset","destinationAsset","amount","recipient","refundTo"] as const;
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
  if (originAsset.length > 512 || destinationAsset.length > 512 || recipient.length > 256 || refundTo.length > 256) {
    return NextResponse.json({ error: "One or more fields exceed the supported length." }, { status: 400 });
  }
  if (!/^\d+$/.test(amount) || amount.length > 78 || BigInt(amount) <= 0n) {
    return NextResponse.json({ error: "Amount must be a positive integer in the token's smallest unit." }, { status: 400 });
  }
  if (originAsset === destinationAsset) return NextResponse.json({ error: "Choose two different assets." }, { status: 400 });

  const slippage = Number(body.slippageTolerance ?? 100);
  if (!Number.isInteger(slippage) || slippage < 0 || slippage > 500) {
    return NextResponse.json({ error: "Slippage must be between 0 and 500 basis points." }, { status: 400 });
  }
  const confidentiality = body.confidentiality ?? "basic";
  if (!["public","basic","advanced"].includes(String(confidentiality))) {
    return NextResponse.json({ error: "Confidentiality must be public, basic or advanced." }, { status: 400 });
  }
  const dry = body.dry !== false;
  if (!process.env.ONECLICK_API_KEY) {
    return NextResponse.json({ error: "Configure ONECLICK_API_KEY on the server before requesting a quote. The 1Click quote endpoint requires partner authentication." }, { status: 503 });
  }

  let caps: Record<string,string> = {};
  try {
    const raw: unknown = JSON.parse(process.env.INTENT_ASSET_CAPS ?? "{}");
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error();
    for (const [asset, cap] of Object.entries(raw)) {
      if (!asset || typeof cap !== "string" || !/^\d{1,78}$/.test(cap) || BigInt(cap) <= 0n) throw new Error();
      caps[asset] = cap;
    }
  } catch {
    return NextResponse.json({ error: "Server policy configuration is invalid." }, { status: 503 });
  }
  if (Object.keys(caps).length && (!Object.hasOwn(caps, originAsset) || BigInt(amount) > BigInt(caps[originAsset]))) {
    return NextResponse.json({ error: "Origin asset or amount exceeds the configured policy." }, { status: 403 });
  }

  try {
    const registryResponse = await fetch(`${BASE}/v0/tokens`, {
      headers: providerHeaders(), cache: "no-store", signal: AbortSignal.timeout(10_000),
    });
    if (!registryResponse.ok) throw new Error("Live asset registry is unavailable.");
    const tokens = await registryResponse.json() as Token[];
    const origin = tokens.find(token => token.assetId === originAsset);
    const destination = tokens.find(token => token.assetId === destinationAsset);
    if (!origin || !destination) return NextResponse.json({ error: "One or both selected assets are no longer supported by 1Click." }, { status: 400 });

    const quoteRequest = {
      dry,
      swapType: "EXACT_INPUT",
      depositType: "ORIGIN_CHAIN",
      originAsset,
      destinationAsset,
      amount,
      recipient,
      recipientType: "DESTINATION_CHAIN",
      refundTo,
      refundType: "ORIGIN_CHAIN",
      slippageTolerance: slippage,
      confidentiality,
      deadline: new Date(Date.now() + 8 * 60 * 1000).toISOString(),
    };
    const response = await fetch(`${BASE}/v0/quote`, {
      method: "POST", headers: providerHeaders(true), body: JSON.stringify(quoteRequest),
      cache: "no-store", signal: AbortSignal.timeout(20_000),
    });
    const payload: any = await response.json().catch(() => null);
    if (!response.ok) {
      const message = payload && typeof payload.message === "string" ? payload.message : "1Click rejected the quote request.";
      return NextResponse.json({ error: message }, { status: 502 });
    }
    const quote = payload?.quote ?? payload;
    if (!dry && (typeof quote?.depositAddress !== "string" || !quote.depositAddress)) {
      return NextResponse.json({ error: "1Click returned no deposit address. No funds have moved." }, { status: 502 });
    }
    return NextResponse.json({
      quote: payload,
      assets: {
        origin: { assetId: origin.assetId, symbol: origin.symbol, blockchain: origin.blockchain, decimals: origin.decimals },
        destination: { assetId: destination.assetId, symbol: destination.symbol, blockchain: destination.blockchain, decimals: destination.decimals },
      },
      safety: {
        dryRun: dry,
        policyMode: Object.keys(caps).length ? "asset-capped" : "uncapped",
        confidentiality,
        executionStarted: false,
        warning: dry
          ? "Preview only. No funds have moved. Commit a separate live quote to receive a deposit address."
          : "Live deposit route created. No funds have moved until you send tokens to the quote-specific deposit address.",
      },
    });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "1Click quote service is unavailable." }, { status: 502 });
  }
}
