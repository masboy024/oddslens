# OddsLens — Prediction-Market Evidence & Discrepancy Radar

**Hackathon:** Solana Perps & Prediction Markets (hackathons.solana.com)
**Deadline:** 8 Dec 2026, 4:00pm ET (= 9 Dec 05:00 WITA) · Judging through 15 Dec
**Status:** fresh collect sealed 7 Dec 2026 10:39 UTC (200 markets, Solana slot
478,556,157) — demo video built (108s, `demo-video.mp4`) and a clean public
repo is ready to upload in `repo-export/`. NOT yet submitted; registration +
submit are Masboy's steps before **9 Dec 05:00 WITA**.
Cross-venue matching added 5 Dec 2026 (see below); the Kalshi feed fix of
7 Dec (see VALIDATION.md §6) replaced zero-price parlay composites with real
priced event markets. Honest finding: the 7 Dec snapshot still yields
**0 same-event matches** — the two venues' most-traded lists cover different
events; the matcher is proven on synthetic pairs and the demo says so.

## Concept

Prediction markets live on several venues (Polymarket, Kalshi, and a growing
set of Solana-native venues), and the same real-world event is often priced
differently on each — while the *rules text and resolution source* that decide
who gets paid are scattered and easy to misread after the fact.

OddsLens is the evidence layer for that:

1. **Collect** — pulls live markets from the public, keyless Polymarket Gamma
   API and Kalshi trade API (prices, volume, liquidity, close time, full
   resolution rules text).
2. **Normalize** — one schema across venues, so comparable events can be lined
   up side by side and price discrepancies flagged.
3. **Seal** — every snapshot becomes an *evidence pack*: the canonical payload
   hashed with SHA-256 and anchored to the Solana slot + blockhash at capture
   time (public RPC). Anyone can later verify exactly what each venue said,
   and when — the "resolution and oracles / data and analytics" wedge the
   hackathon brief explicitly asks for.
4. **Show** — a zero-build static demo (`public/index.html`) renders the
   latest sealed pack, including a cross-venue matches table.
5. **Match** — `src/match.mjs` pairs Polymarket vs Kalshi markets on normalized
   question tokens (Jaccard ≥ 0.25, ≥ 2 shared tokens), computes the yes-price
   gap in percentage points, and flags gaps ≥ 5pp (`notable` ≥ 5pp, `large`
   ≥ 10pp). Matches are sealed inside the evidence pack, so the hash covers
   them too. Honest finding 5 Dec: the 04:06 WITA snapshot (25+25 top-volume
   markets) yields **0 matches** — the two venues' top-volume lists cover
   different events (sports/music vs politics/econ) — which is why the
   collector now fetches 100 per venue by default. Live re-collect must
   confirm matches appear at that width.

Why Solana: the anchor is a Solana slot/blockhash, the pack format is built
to be committed on-chain via a memo transaction next, and Solana-native
prediction venues are the fastest-growing side of this market — they need a
neutral evidence trail their (often thin) resolution processes can point to.

## Run it

```bash
npm run probe    # prove the 3 public endpoints answer (no API keys)
npm run collect  # fetch + normalize + seal -> data/evidence.json
npm test         # smoke-test the sealed pack's shape
```

Then open `public/index.html` (serve the folder, e.g. `npx serve .`).

## Layout

- `src/probe.mjs` — endpoint reachability probe
- `src/collect.mjs` — collector + evidence-pack sealer
- `public/index.html` — demo UI (renders `data/evidence.json`)
- `tests/smoke.mjs` — pack shape checks
- `data/evidence.json` — latest sealed snapshot (generated)
- `VALIDATION.md` — hackathon + technical validation report (5 Dec 2026)

## Data sources (all verified live from this machine, 5 Dec 2026)

| Source | Endpoint | Key? | Result |
|---|---|---|---|
| Polymarket Gamma | `gamma-api.polymarket.com/markets` | no | ✅ 200, real prices/volume/liquidity |
| Kalshi | `api.elections.kalshi.com/trade-api/v2/markets` | no | ✅ 200, binary markets filterable |
| Solana RPC | `api.mainnet-beta.solana.com` | no | ✅ 200, slot + blockhash |
| Drift (perps alt. angle) | `data.api/dlob/mainnet-beta.api.drift.trade` | no | ❌ unreachable from this VM (HTTP 000) |
| Jupiter Price / Pyth Hermes | — | now keyed | ❌ 404 / 401 |

Full detail in `VALIDATION.md`.
