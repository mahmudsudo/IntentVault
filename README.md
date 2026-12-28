# IntentVault

**A policy-first confidential cross-chain swap workspace powered by NEAR Intents 1Click.**

IntentVault discovers the live supported-asset registry, previews an exact-input swap, commits a live quote, gives the user the quote-specific deposit address, and tracks execution through settlement or refund.

## Implemented

- Fetches supported assets live from `GET /v0/tokens`.
- Converts human-readable amounts into exact integer smallest units using the source token's decimals.
- Validates asset support against the live registry on the server.
- Enforces positive amounts, bounded slippage, distinct assets and optional per-asset spending caps.
- Requests dry-run quote previews.
- Commits live quotes with `dry: false`, returning a quote-specific deposit address.
- Supports the documented basic and advanced confidentiality modes.
- Supports optional deposit memo display/copy.
- Notifies 1Click of the origin transaction hash.
- Polls status until `SUCCESS`, `REFUNDED` or `FAILED`.
- Keeps provider credentials server-side.

## Flow

1. Select origin and destination assets.
2. Enter the human-readable amount, recipient and refund address.
3. Preview the quote without creating a deposit route.
4. Commit the quote to receive a deposit address.
5. Send the exact origin asset from your own wallet to the quote-specific address.
6. Optionally notify 1Click with the transaction hash.
7. Track status until settlement or refund.

## Run locally

Node.js 22+.

```bash
npm install
npm run dev
```

## Environment variables

- `ONECLICK_BASE_URL` defaults to `https://1click.chaindefuser.com`.
- `ONECLICK_API_KEY` optional partner API key.
- `ONECLICK_JWT` optional partner JWT for the authenticated fee schedule. The API accepts the partner JWT as `X-API-Key` or `Authorization: Bearer`.
- `INTENT_ASSET_CAPS` optional JSON map from assetId to maximum origin amount in smallest units.

Partner credentials are optional for the standard 1Click quote flow. Without a partner JWT, most non-`ANY_INPUT` quotes incur an additional 0.25% (25 bps) platform fee; authenticated requests use the partner fee schedule. Keep any credentials server-side; never expose them as `NEXT_PUBLIC_*` variables. Read the quote response and provider terms before sending funds.

## Confidentiality

Foreign-to-foreign swaps can use `confidentiality: basic` or `advanced` on a standard origin-chain deposit and destination-chain delivery. Confidentiality is a private execution route, not a promise of anonymity or privacy from the service provider. Provider systems process transaction information and apply screening/compliance controls.

## Important safety notes

- NEAR Intents currently has no testnet. Do not use funds you cannot afford to lose, and verify the live quote, source chain, asset, deposit address, memo and refund address before any transfer.
- A preview quote does not move funds.
- A live quote creates a deposit address but still does not move funds.
- Send only the exact source asset on the correct source chain.
- Include a deposit memo when the quote requires one.
- Do not retry after a timeout until you check status.
- The refund address must be valid on the origin chain.
- This is unaudited hackathon software.

## References

- [1Click API quickstart](https://docs.agentsonintents.com/integration/distribution-channels/1click-api/quickstart/making-a-request)
- [Confidential Swaps](https://docs.agentsonintents.com/integration/distribution-channels/1click-api/quickstart/confidential-swaps)
- [Supported assets](https://docs.agentsonintents.com/resources/asset-support)
- [1Click status API](https://docs.agentsonintents.com/api-reference/oneclick/check-swap-execution-status)
- [Confidential Intents terms](https://docs.agentsonintents.com/security-compliance/terms-of-service)
