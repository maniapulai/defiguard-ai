# DeFiGuard AI

A production Web3 risk intelligence dashboard. Users paste any Ethereum wallet
address and get live on-chain analysis: portfolio overview, token holdings,
recent transactions, smart-contract interactions, a 0–100 risk score with
factor breakdown, AI-generated insights, and a curated DeFi protocol safety
registry.

## Architecture

This is a pnpm monorepo with two artifacts:

- `artifacts/defiguard/` — React + Vite frontend (kind: web, served at `/`).
  Dark-mode UI with cyan/teal accent. Routes:
  - `/` landing page
  - `/app` dashboard (portfolio overview, tokens, recent activity)
  - `/app/risk` risk analyzer (score gauge, factor bars, breakdown, alerts)
  - `/app/insights` AI insights (summary, risk explanation, behavior, suggestions)
  - `/app/protocols` curated DeFi protocol safety registry
- `artifacts/api-server/` — Express 5 backend (kind: api, base `/api`).

Shared API contract lives in `lib/api-spec/openapi.yaml`. Run
`pnpm --filter @workspace/api-spec run codegen` after editing it to regenerate:
- `lib/api-client-react/` — React Query hooks
- `lib/api-zod/` — Zod schemas

## Backend modules

- `src/lib/etherscan.ts` — Etherscan v2 API client (chainid=1). Built-in
  request throttle (~2.5 req/sec) to stay under the free-tier rate limit, plus
  a long-lived in-memory cache for contract verification lookups.
- `src/lib/wallet.ts` — Aggregates ETH balance, ERC-20 holdings (derived from
  `tokentx` history), recent transactions, and contract interactions for a
  wallet. 30-second per-wallet cache.
- `src/lib/risk.ts` — Computes a 0–100 risk score from five weighted factors:
  Contract Trust (0.30), Token Quality (0.25), Diversity (0.15), Activity
  (0.15), Verification (0.15). Generates grade (A–F), verdict, and alerts.
- `src/lib/protocols.ts` — Curated registry of 15 well-known DeFi protocols
  with safety labels (audited / established / emerging / risky).
- `src/lib/openai.ts` — OpenAI client (uses Replit AI integration env vars).
- `src/routes/wallet.ts` — Wallet/risk/insights endpoints.
- `src/routes/protocols.ts` — Protocol registry endpoint.

## AI insights

Uses `gpt-5-mini` via the Replit AI integration with
`response_format: { type: "json_object" }` and `max_completion_tokens: 4000`
(reasoning models consume tokens internally; budget must be generous). Sends a
structured wallet telemetry payload and asks for `summary`, `riskExplanation`,
`behaviorPatterns[]`, `safetySuggestions[]`.

## Required environment variables

- `ETHERSCAN_API_KEY` — Etherscan v2 API key (free tier supported)
- `AI_INTEGRATIONS_OPENAI_BASE_URL` — provisioned by the OpenAI Replit AI integration
- `AI_INTEGRATIONS_OPENAI_API_KEY` — provisioned by the OpenAI Replit AI integration

## Free-tier notes

- Token USD pricing is not included (would require a paid price feed). The
  dashboard reports ETH USD value via Etherscan's `ethprice` endpoint and
  shows raw token balances.
- ERC-20 balances are derived from token-transfer history (`tokentx`) since
  Etherscan's direct token-balance endpoint requires a paid plan.
- Contract verification is queried for the top ~15 active token contracts
  and top ~12 contract interactions per wallet to stay within rate limits.
