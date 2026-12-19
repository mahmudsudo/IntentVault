# IntentVault — confidential intent execution on BNB Chain

IntentVault is a policy-controlled intent wallet for people and autonomous agents. A user defines an outcome (for example, swap no more than a stated amount within a slippage bound); the system validates the intent, checks policy limits, and routes execution through NEAR Intents where supported.

## Product boundary
- Intent creation and simulation are separate from execution.
- Every intent has expiry, spend cap, allowed assets, slippage bound, and revocation state.
- The user approves the final execution; agents cannot silently expand permissions.
- Show quote provenance, route, fees, and execution evidence.

## Planned integration
Use the official NEAR Intents SDK / APIs and BNB Chain integrations only where supported by the official track docs. Do not imply that a local mock is a live cross-chain settlement.

## Status
Bootstrap only. Live NEAR Intents integration and verifiable BNB Chain flow remain to be implemented and tested.
