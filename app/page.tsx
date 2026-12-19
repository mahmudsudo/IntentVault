"use client";

import { FormEvent, useEffect, useState } from "react";

type Token = { assetId: string; symbol: string; blockchain: string; decimals: number; price?: number };
type QuoteResult = { quote?: Record<string, unknown>; safety?: { warning: string }; error?: string; details?: unknown };

export default function Home() {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [amount, setAmount] = useState("");
  const [recipient, setRecipient] = useState("");
  const [refundTo, setRefundTo] = useState("");
  const [slippage, setSlippage] = useState("100");
  const [result, setResult] = useState<QuoteResult | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/tokens").then(r => r.json()).then((data: Token[]) => {
      if (Array.isArray(data)) {
        setTokens(data);
        const bnb = data.filter(t => /bnb|bsc/i.test(t.blockchain));
        if (bnb.length > 1) { setOrigin(bnb[0].assetId); setDestination(bnb[1].assetId); }
        else if (data.length > 1) { setOrigin(data[0].assetId); setDestination(data[1].assetId); }
      }
    }).catch(() => setResult({ error: "Could not load the live NEAR Intents token registry." }));
  }, []);

  async function preview(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setResult(null);
    try {
      const response = await fetch("/api/quote", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ originAsset: origin, destinationAsset: destination, amount, recipient, refundTo, slippageTolerance: Number(slippage) }),
      });
      const data = await response.json();
      setResult(data);
    } catch {
      setResult({ error: "Network error while requesting the quote." });
    } finally { setBusy(false); }
  }

  const tokenLabel = (t: Token) => `${t.symbol} · ${t.blockchain} · ${t.assetId}`;

  return <main>
    <header>
      <div className="eyebrow">NEAR Intents · BNB Privacy Hackathon</div>
      <h1>IntentVault</h1>
      <p>Policy-first confidential intent previews. Define the outcome, enforce your limits, and inspect the live route before you authorize anything.</p>
    </header>
    <section className="panel">
      <h2>Build a confidential swap intent</h2>
      <form onSubmit={preview}>
        <div className="grid">
          <div><label>From asset</label><select value={origin} onChange={e=>setOrigin(e.target.value)} required>
            <option value="">Select source asset</option>{tokens.map(t=><option key={t.assetId} value={t.assetId}>{tokenLabel(t)}</option>)}
          </select></div>
          <div><label>To asset</label><select value={destination} onChange={e=>setDestination(e.target.value)} required>
            <option value="">Select destination asset</option>{tokens.map(t=><option key={t.assetId} value={t.assetId}>{tokenLabel(t)}</option>)}
          </select></div>
          <div><label>Amount (smallest token unit)</label><input value={amount} onChange={e=>setAmount(e.target.value)} inputMode="numeric" placeholder="e.g. 1000000" required /></div>
          <div><label>Maximum slippage (basis points, max 500)</label><input value={slippage} onChange={e=>setSlippage(e.target.value)} type="number" min="0" max="500" required /></div>
          <div><label>Recipient address (destination chain)</label><input value={recipient} onChange={e=>setRecipient(e.target.value)} placeholder="0x… or supported address" required /></div>
          <div><label>Refund address (origin chain)</label><input value={refundTo} onChange={e=>setRefundTo(e.target.value)} placeholder="Origin-chain refund address" required /></div>
        </div>
        <button disabled={busy || !tokens.length}>{busy ? "Requesting live quote…" : "Preview confidential intent"}</button>
      </form>
      <p className="note">The app requests a live quote with <code>dry: true</code> and <code>confidentiality: basic</code>. This is a preview only; it cannot move funds.</p>
    </section>
    {result && <section className="panel"><h2>Quote and policy result</h2>
      <div className="result">{result.error ? result.error : JSON.stringify(result, null, 2)}</div>
      {result.safety && <p className="note">{result.safety.warning}</p>}
    </section>}
    <section className="panel">
      <h2>Execution safety</h2>
      <p>Current build enforces positive integer amounts, distinct assets, and a bounded slippage policy. It does not request a wallet signature or create a deposit address. Live execution, wallet authorization, and transaction-status tracking are separate release gates.</p>
    </section>
  </main>;
}
