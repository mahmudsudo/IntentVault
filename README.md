# IntentVault

A policy-first NEAR Intents quote preview for the BNB Chain privacy hackathon.

## Current scope

- Fetches the live token registry and requests an exact-input dry-run quote with basic confidentiality.
- Validates positive integer amounts, distinct assets and a maximum slippage of 500 basis points.
- Optionally enforces per-origin-asset spend caps on the server.
- Displays the provider response and explicitly labels the flow as a preview.

**No funds move.** Wallet authorization, deposit, execution, settlement tracking and revocation are not implemented. Basic confidentiality is a provider request, not a guarantee of end-to-end privacy. This is not an audited wallet.

## Run locally

```sh
npm install
npm run dev
```

Open http://localhost:3000. Enter amounts in the origin token's smallest units and use valid destination and refund addresses for the selected chains.

## Configuration

- `ONECLICK_BASE_URL`: optional provider base URL (defaults to the public 1Click API).
- `ONECLICK_API_KEY`: optional provider API key, server-side only.
- `INTENT_ASSET_CAPS`: optional JSON object mapping exact origin asset IDs to positive integer strings in smallest units. When nonempty, only listed origin assets are permitted. Invalid configuration fails closed. An empty or absent object means uncapped preview.

Example configuration (replace the key with an actual registry asset ID):

```sh
INTENT_ASSET_CAPS='{"ASSET_ID_FROM_REGISTRY":"1000000"}'
```

## Verification

```sh
npm run build
```

GitHub Actions checks the production build. A passing build does not establish a successful quote or settlement. Render configuration is in `render.yaml`.

## Next release gates

Implement explicit wallet authorization, persistent policy and revocation, verified execution and status tracking. Test the full flow with supported assets and record real transaction evidence before claiming cross-chain settlement.
