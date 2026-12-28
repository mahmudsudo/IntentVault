"use client";
import { FormEvent,useEffect,useMemo,useState } from "react";

type Token={assetId:string;symbol:string;blockchain:string;decimals:number;price?:number};
type QuoteState={quote:any;assets?:any;safety?:{dryRun:boolean;confidentiality:string;warning:string};error?:string};
type StatusState={status?:string;updatedAt?:string;swapDetails?:any;error?:string};

function toAtomic(value:string,decimals:number){if(!/^\d+(\.\d*)?$/.test(value))throw new Error("Enter a valid decimal amount.");const [whole,fraction=""]=value.split(".");if(fraction.length>decimals)throw new Error(`This asset supports at most ${decimals} decimal places.`);return (BigInt(whole)*10n**BigInt(decimals)+BigInt((fraction+"0".repeat(decimals)).slice(0,decimals)||"0")).toString();}
function formatAtomic(value:string|number|bigint|undefined,decimals:number){if(value===undefined||value===null)return "—";const n=BigInt(value);const base=10n**BigInt(decimals);const whole=n/base;const frac=(n%base).toString().padStart(decimals,"0").replace(/0+$/,"");return frac?`${whole}.${frac}`:whole.toString();}
function quoteBody(data:any){return data?.quote?.quote??data?.quote??{};}

export default function Home(){
 const [tokens,setTokens]=useState<Token[]>([]);
 const [origin,setOrigin]=useState("");
 const [destination,setDestination]=useState("");
 const [amount,setAmount]=useState("0.01");
 const [recipient,setRecipient]=useState("");
 const [refundTo,setRefundTo]=useState("");
 const [slippage,setSlippage]=useState("100");
 const [confidentiality,setConfidentiality]=useState("basic");
 const [preview,setPreview]=useState<QuoteState|null>(null);
 const [live,setLive]=useState<QuoteState|null>(null);
 const [txHash,setTxHash]=useState("");
 const [status,setStatus]=useState<StatusState|null>(null);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");

 const source=tokens.find(t=>t.assetId===origin);
 const target=tokens.find(t=>t.assetId===destination);
 const liveQuote=quoteBody(live);
 const depositAddress=liveQuote.depositAddress as string|undefined;
 const depositMemo=liveQuote.depositMemo as string|undefined;

 useEffect(()=>{let active=true;(async()=>{try{const r=await fetch("/api/tokens");const d=await r.json();if(!r.ok||!Array.isArray(d))throw new Error(d.error||"Registry unavailable.");if(!active)return;setTokens(d);const zec=d.find((t:Token)=>t.symbol==="ZEC"&&/zcash|zec/i.test(t.blockchain));const bnbUsdt=d.find((t:Token)=>t.symbol==="USDT"&&/bnb|binance/i.test(t.blockchain));setOrigin(zec?.assetId??d[0]?.assetId??"");setDestination(bnbUsdt?.assetId??d.find((t:Token)=>t.assetId!==zec?.assetId)?.assetId??"");}catch(e){if(active)setMessage(e instanceof Error?e.message:"Could not load the live token registry.");}})();return()=>{active=false};},[]);

 async function requestQuote(dry:boolean){
  setBusy(true);setMessage("");if(dry){setPreview(null);setLive(null);setStatus(null);}
  try{
   if(!source||!target)throw new Error("Select supported origin and destination assets.");
   if(origin===destination)throw new Error("Choose different assets.");
   if(!recipient.trim()||!refundTo.trim())throw new Error("Recipient and origin-chain refund addresses are required.");
   const atomic=toAtomic(amount,source.decimals);
   const r=await fetch("/api/quote",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({originAsset:origin,destinationAsset:destination,amount:atomic,recipient:recipient.trim(),refundTo:refundTo.trim(),slippageTolerance:Number(slippage),confidentiality,dry})});
   const d=await r.json();if(!r.ok)throw new Error(d.error||"Quote request failed.");
   if(dry){setPreview(d);setMessage("Indicative quote received. No funds moved.");}
   else{setLive(d);setMessage("Live deposit route created. No funds moved until you send to its deposit address.");}
  }catch(e){setMessage(e instanceof Error?e.message:"Could not request quote.");}
  finally{setBusy(false);}
 }

 async function copy(value:string,label:string){try{await navigator.clipboard.writeText(value);setMessage(label+" copied.");}catch{setMessage("Clipboard unavailable. Select and copy manually.");}}
 async function notifyDeposit(){
  if(!depositAddress||!txHash.trim())return;
  setBusy(true);
  try{const r=await fetch("/api/deposit/submit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({depositAddress,memo:depositMemo,txHash:txHash.trim()})});const d=await r.json();if(!r.ok)throw new Error(d.error||"Deposit notification failed.");setMessage("Deposit transaction submitted to 1Click for faster detection.");}
  catch(e){setMessage(e instanceof Error?e.message:"Could not submit transaction hash.");}
  finally{setBusy(false);}
 }
 async function checkStatus(){
  if(!depositAddress)return;
  setBusy(true);
  try{const params=new URLSearchParams({depositAddress});if(depositMemo)params.set("depositMemo",depositMemo);const r=await fetch("/api/status?"+params.toString(),{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Status request failed.");setStatus(d);}
  catch(e){setMessage(e instanceof Error?e.message:"Status lookup failed.");}
  finally{setBusy(false);}
 }
 async function trackUntilDone(){
  if(!depositAddress)return;setBusy(true);setMessage("Tracking the swap. Keep this tab open or check again later.");
  try{const terminal=new Set(["SUCCESS","REFUNDED","FAILED"]);for(let i=0;i<180;i++){const params=new URLSearchParams({depositAddress});if(depositMemo)params.set("depositMemo",depositMemo);const r=await fetch("/api/status?"+params.toString(),{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Status request failed.");setStatus(d);if(terminal.has(String(d.status))){setMessage("Swap reached terminal state: "+d.status);return;}await new Promise(resolve=>setTimeout(resolve,5000));}setMessage("Swap is still processing. Check status again before retrying or sending more funds.");}
  catch(e){setMessage(e instanceof Error?e.message:"Could not track the swap.");}
  finally{setBusy(false);}
 }

 const tokenLabel=(t:Token)=>`${t.symbol} · ${t.blockchain}`;
 const formatOutput=(q:any,formatted:string,raw:string)=>q[formatted]??(q[raw]!==undefined&&target?formatAtomic(q[raw],target.decimals):undefined);
 const output=live?formatOutput(liveQuote,"amountOutFormatted","amountOut"):formatOutput(quoteBody(preview),"amountOutFormatted","amountOut");
 const minOutput=live?formatOutput(liveQuote,"minAmountOutFormatted","minAmountOut"):formatOutput(quoteBody(preview),"minAmountOutFormatted","minAmountOut");
 const expiry=liveQuote.expirationTime??liveQuote.expiry??liveQuote.deadline;

 return <main>
  <header><div className="eyebrow">NEAR Intents · BNB Privacy Hackathon</div><h1>IntentVault</h1><p>Policy-first cross-chain swaps with confidential execution. Resolve live assets, preview the route, commit a quote-specific deposit address, and follow settlement from one workspace.</p><span className="pill">1Click API · Confidentiality controls · Settlement tracking</span></header>
  <section className="panel"><h2>1. Define the intent</h2><form onSubmit={(e:FormEvent)=>{e.preventDefault();requestQuote(true);}}>
   <div className="grid">
    <div><label>From asset</label><select value={origin} onChange={e=>{setOrigin(e.target.value);setPreview(null);setLive(null);}} required><option value="">Select source</option>{tokens.map(t=><option key={t.assetId} value={t.assetId}>{tokenLabel(t)}</option>)}</select>{source&&<p className="note">Asset ID: {source.assetId} · {source.decimals} decimals</p>}</div>
    <div><label>To asset</label><select value={destination} onChange={e=>{setDestination(e.target.value);setPreview(null);setLive(null);}} required><option value="">Select destination</option>{tokens.map(t=><option key={t.assetId} value={t.assetId}>{tokenLabel(t)}</option>)}</select>{target&&<p className="note">Asset ID: {target.assetId} · {target.decimals} decimals</p>}</div>
    <div><label>Amount ({source?.symbol??"origin token"})</label><input value={amount} onChange={e=>setAmount(e.target.value)} inputMode="decimal" placeholder="0.01" required/></div>
    <div><label>Maximum slippage (bps, max 500)</label><input value={slippage} onChange={e=>setSlippage(e.target.value)} type="number" min="0" max="500" required/></div>
    <div><label>Destination-chain recipient</label><input value={recipient} onChange={e=>setRecipient(e.target.value)} placeholder="Destination wallet address" required/></div>
    <div><label>Origin-chain refund address</label><input value={refundTo} onChange={e=>setRefundTo(e.target.value)} placeholder="Refund address on source chain" required/></div>
    <div><label>Execution confidentiality</label><select value={confidentiality} onChange={e=>setConfidentiality(e.target.value)}><option value="basic">Basic confidential</option><option value="advanced">Advanced confidential</option></select></div>
   </div>
   <button disabled={busy||!tokens.length}>{busy?"Requesting…":"Preview confidential swap"}</button>
  </form><p className="note">The amount is converted to the source token's smallest unit on the server. The app checks both asset IDs against the live 1Click token registry.</p></section>
  {preview&&<section className="panel"><h2>2. Review the indicative quote</h2><div className="result"><p>Estimated output: {quoteBody(preview).amountOutFormatted??quoteBody(preview).amountOut??"—"} {target?.symbol}</p><p>Minimum output: {quoteBody(preview).minAmountOutFormatted??quoteBody(preview).minAmountOut??"—"}</p><p>Confidentiality: {preview.safety?.confidentiality}</p><p>{preview.safety?.warning}</p></div><button onClick={()=>requestQuote(false)} disabled={busy}>Commit quote and create deposit address</button></section>}
  {live&&<section className="panel"><h2>3. Deposit to execute</h2><div className="result"><strong>Live quote created</strong><p>Expected output: {output??"See quote details"} {target?.symbol}</p>{minOutput&&<p>Minimum output: {minOutput} {target?.symbol}</p>}{expiry&&<p>Quote expires: {String(expiry)}</p>}<p>Deposit address</p><p style={{wordBreak:"break-all"}}>{depositAddress??"No deposit address returned"}</p>{depositMemo&&<p>Deposit memo (must be included): {depositMemo}</p>}<button className="secondary" onClick={()=>depositAddress&&copy(depositAddress,"Deposit address")} disabled={!depositAddress}>Copy deposit address</button>{depositMemo&&<button className="secondary" onClick={()=>copy(depositMemo,"Deposit memo")}>Copy memo</button>}</div><p className="note">Send exactly the source asset to this quote-specific address using the correct source chain. If a memo is shown, include it. Do not send other assets. There is no NEAR Intents testnet; use a small amount.</p><label>Origin-chain transaction hash</label><input value={txHash} onChange={e=>setTxHash(e.target.value)} placeholder="Paste transaction hash after sending"/><button onClick={notifyDeposit} disabled={busy||!txHash.trim()}>Notify 1Click of deposit</button><button className="secondary" onClick={checkStatus} disabled={busy}>Check settlement status</button><button onClick={trackUntilDone} disabled={busy}>Track until terminal status</button></section>}
  {status&&<section className="panel"><h2>4. Swap status</h2><div className="result"><strong>{status.status??"Unknown"}</strong><p>Last updated: {status.updatedAt??"—"}</p>{status.swapDetails&&<pre>{JSON.stringify(status.swapDetails,null,2)}</pre>}</div></section>}
  {message&&<section className="panel"><h2>Activity</h2><div className="result">{message}</div></section>}
  <section className="panel"><h2>Confidentiality and execution model</h2><div className="columns"><div className="tile"><strong>Confidential swap</strong><p>Foreign-to-foreign swaps can request basic or advanced confidentiality with the same quote → deposit → settlement flow.</p></div><div className="tile"><strong>Policy guardrails</strong><p>Asset support is verified live, amounts are integer-safe, slippage is bounded, and optional per-asset caps can be enforced server-side.</p></div><div className="tile"><strong>Honest status</strong><p>Quotes do not move funds. A committed quote returns a deposit address; settlement is only complete when 1Click reports SUCCESS.</p></div></div><p className="note">Confidential execution is not a promise of anonymity or privacy from the service provider. 1Click processes transaction information and applies compliance and security controls. Read the provider terms and verify every address before depositing.</p></section>
 </main>;
}
