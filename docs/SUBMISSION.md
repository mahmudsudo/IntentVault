# BNB Privacy Hackathon — NEAR Intents Submission Pack

## Project
**IntentVault — Confidential cross-chain swaps with policy guardrails**

One-line: Discover live assets, preview a cross-chain swap, choose basic or advanced confidentiality, create a quote-specific deposit route, and track settlement.

- Track: NEAR Intents — Confidential Intents
- Repository: https://github.com/mahmudsudo/IntentVault
- Demo: https://intentvault.onrender.com
- Settlement API: NEAR Intents 1Click

## What it does
IntentVault retrieves the live supported-asset registry, converts human-readable amounts into exact smallest-unit integers, validates both assets, applies optional per-asset caps and bounded slippage, and requests a dry-run quote. A second explicit action commits a live quote and returns the deposit address. The user sends the source asset from their own wallet and can notify 1Click with the transaction hash. The app polls status until success, refund or failure.

The quote flow supports the documented basic and advanced confidentiality settings.

## Demo sequence
1. Show the asset list loaded from 1Click.
2. Select source and destination assets.
3. Enter amount, recipient and refund address.
4. Choose basic or advanced confidentiality and set slippage.
5. Preview the quote and show that no funds moved.
6. Commit the quote and copy the deposit address and any memo.
7. Send a small source-chain deposit, notify 1Click with the transaction hash, and track status.
8. Show terminal SUCCESS and destination transaction hash only after settlement.

## X post draft
Cross-chain swaps need more than a quote. Users need to know what they are authorizing, where to deposit, how refunds work and whether settlement actually completed.

IntentVault adds live asset validation, policy limits, basic/advanced confidentiality, quote-specific deposit routes and settlement tracking to NEAR Intents 1Click.

Demo: https://intentvault.onrender.com
Code: https://github.com/mahmudsudo/IntentVault

@BNBCHAIN #BNBPrivacyHackathon

## 3-minute video outline
0:00–0:25 — Problem: a swap quote is not the same as a completed swap. Users need clarity around asset IDs, slippage, deposit addresses, refunds and execution status.

0:25–0:55 — Product: introduce IntentVault and its policy-first flow.

0:55–1:35 — Live quote: select assets, amount, recipient, refund address and confidentiality. Preview the quote without moving funds.

1:35–2:10 — Commit and deposit: commit the quote, inspect the unique deposit address and memo, then send a small amount from the source wallet.

2:10–2:40 — Settlement: notify 1Click with the transaction hash and show status progression. Show destination-chain evidence only after SUCCESS.

2:40–3:00 — Close: explain who benefits: users and agents that need auditable intent execution with confidentiality controls. Show repo and demo.

## Submission checklist
- [x] Public source repository
- [x] Live web demo
- [x] Live asset registry, dry-run and live quote flow
- [x] Basic/advanced confidentiality options
- [x] Deposit notification and status tracking
- [ ] Optionally configure ONECLICK_JWT or ONECLICK_API_KEY on Render for the authenticated partner fee schedule; otherwise disclose the additional 0.25% unauthenticated fee on most non-ANY_INPUT quotes
- [ ] Complete a small verifiable confidential swap
- [ ] Publish X post and upload video pitch
- [ ] Paste all links and settlement evidence into HackQuest
