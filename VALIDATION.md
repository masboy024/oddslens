# VALIDATION — Solana Perps & Prediction Markets Hackathon

Validated: **Sat 5 Dec 2026, ~12:05 WITA** (live reads + live API tests from the VM).
Project scaffold: **OddsLens** (this folder). Nothing submitted, nobody registered, Rp0 spent.

## 1. Official facts — re-verified from the live page

Source: https://hackathons.solana.com/hackathons/perps-and-prediction-markets (read 5 Dec 2026 04:04 UTC)

| Item | Status | Value |
|---|---|---|
| Main track pool | ✅ verified | $50,000, Solana Foundation, judged across every submission |
| Places | ✅ verified | 1st $9,900 / 2nd $9,000 / 3rd $8,500 / 4th $8,000 / 5th $7,500 / 6th $7,100 |
| Deadline | ✅ verified | **Tuesday 8 Dec, 4:00pm ET = Wed 9 Dec 05:00 WITA** |
| Judging | ✅ verified | through 15 Dec; winners announced on the site |
| Build window | ✅ verified | work must be built during the hackathon (1–8 Dec); new features on existing projects count, judges score only the new work |
| Submit format | ✅ verified | Register → **Submit Project** before deadline; ≥1 link required (GitHub, live demo, or video); teammates invitable from the form; edits allowed until close; **one submission per team** |
| Eligibility | ✅ verified | individuals & teams; open-source components fine if declared. No KYC, geo-lock, or X-posting requirement appears anywhere on the page |
| Judging question | ✅ verified | "Could this be a real product that people will actually use?" — real user/problem, working end-to-end demo, reason it belongs on Solana, quality of execution |
| Judges/partners | ✅ verified | Phoenix, World, Solflare listed as judging the main track |
| **Payout mechanism** | ⚠️ **UNVERIFIED** | Page says only: "Winners are contacted through the site about payout." Currency (USDC?), wallet, and any KYC/tax step at payout are **not stated** — must be confirmed before counting this as cashable |
| Sponsor bounty PREDICT pm-AMM $1,000 | ✅ verified — SKIP | Explicitly an **investment, not a grant** (plus Backable raise support). Fails the cashable filter; ignored |
| Free RPC offers | ✅ verified | OrbitFlare Developer 1 week + Helius Developer 1 month free for participants, no card. Not needed for the chosen angle (public RPC suffices); available if the build needs more throughput |

## 2. Winnability check

- **Registrants:** 1,115+ on launch day (page counter at the time, reported by Solana Compass / CryptoBriefing). Current registrant count not publicly visible on the page anymore.
- **Submissions so far:** 18 recorded at the early launch stage (third-party reports, 1 Dec). **Current submission count: UNVERIFIED** — the public page exposes no live submission counter/list without logging in. Historically only a fraction of registrants ship; a realistic final field is likely in the low hundreds, competing for 6 paid places.
- **Profile of the field:** Solana-native trading teams are the home crowd here (two of three judges run perps products). Most entries will predictably be perp DEX UIs, trading terminals, and bots — the crowded wedge.
- **Our realistic edge:** (1) a working end-to-end data pipeline on day one of building, not a mock; (2) the brief explicitly lists **"Infrastructure: price feeds, data and analytics, risk dashboards, settlement"** and **"resolution and oracles"** as wanted wedges — OddsLens sits exactly there, where the field is thinner; (3) cross-venue (Polymarket × Kalshi) coverage with a Solana-anchored evidence trail is a differentiated story vs. yet-another-terminal; (4) our agent-research pipeline (TailScout precedent) is built for exactly this collect→normalize→verify shape.
- **Honest rating: MEDIUM-LOW.** 6 paid places against a Solana-native field is a lottery-grade shot, but the wedge choice + working demo maximizes what is controllable. Build cost is time only (Rp0), inside the 1–8 Dec window.

## 3. Technical validation — two angles, live-tested

All tests run from this VM on 5 Dec 2026 (curl + Node fetch, no keys, no accounts).

### Angle A — Prediction-market research/evidence tool ✅ CHOSEN

| Endpoint | Test | Result |
|---|---|---|
| Polymarket Gamma `GET /markets` | curl + Node | ✅ **200** — real markets with outcomePrices, volume, liquidity, rules text, end dates |
| Kalshi `GET /trade-api/v2/markets?status=open` | curl + Node | ✅ **200** — real markets; binary markets filterable via `market_type=binary` (default page leads with multivariate events — collector filters) |
| Solana public RPC `getSlot` / `getLatestBlockhash` | curl + Node | ✅ **200** — slot 477,636,107 at seal time; used as the evidence anchor |
| **End-to-end** | `npm run collect` | ✅ **50 markets sealed** (25 Polymarket + 25 Kalshi), sha256 `c76a6931…d807e`, smoke test passes |

### Angle B — Solana perps paper-trading simulator ❌ REJECTED (data access)

| Endpoint | Result |
|---|---|
| Drift `data.api.drift.trade`, `dlob.drift.trade`, `mainnet-beta.api.drift.trade` | ❌ **HTTP 000 on all three** — unreachable from this VM (connection failure) |
| Jupiter Price API v2 | ❌ 404 (moved behind API key) · lite-api also 404 |
| Pyth Hermes | ❌ 401 unauthorized (now keyed) |
| Binance spot | ❌ 451 geo-restricted |
| Coinbase / Kraken spot tickers | ✅ 200 — real SOL prices, but **spot only**: no funding rates, no perp mark prices, no Solana-venue data |

A perps simulator whose perp-specific data (funding, mark price from Solana venues)
cannot be reached from the build machine would end up simulating on generic spot
prices — indistinguishable from any CEX demo and weak on the "belongs on Solana"
judging axis. Rejected on evidence, not preference.

**Decision: Angle A (OddsLens).** Both of its data sources answer keyless from the
VM today, the full pipeline already runs, and it matches our strongest existing
skill (research/evidence agents).

## 4. Scaffold state (this folder)

- `src/probe.mjs` — endpoint probe (`npm run probe`) ✅ ran green
- `src/collect.mjs` — collector + evidence sealer (`npm run collect`) ✅ produced `data/evidence.json` (50 markets, hash + Solana slot anchor)
- `public/index.html` — zero-build demo rendering the sealed pack
- `tests/smoke.mjs` — pack-shape smoke test ✅ passes
- `README.md` — concept, run instructions, source table

## 5. Remaining steps to submit (none done yet)

1. **Build-out (5–8 Dec):** cross-venue event matching + discrepancy flags; per-market evidence view (rules text + resolution source); commit the evidence hash on-chain via a Solana memo transaction (needs a throwaway wallet + dust SOL — flag: this is the only step that may touch funds; a devnet memo achieves the demo with zero real money); optional venue #3 if a Solana-native prediction API proves keyless-reachable.
2. **Public repo** under masboy024 GitHub + live demo hosting (GitHub Pages/Netlify — both already in use, free).
3. **Demo video** ≤3 min (captions, no TTS available on VM — same pattern as previous entries).
4. **Registration + Submit Project** on hackathons.solana.com before **9 Dec 05:00 WITA** — registration is Masboy's account step (no personal data was entered by this validation).
5. **Before submit:** re-confirm payout mechanics if the site discloses them post-registration; re-check the official page for rule changes.
6. **After submit (doctrine: submit is not the finish line):** judging runs through 15 Dec; winners announced on the site — escort = check the official page at judging close and verify any win against the payout contact before reporting.

## 4. Reseal 6 Dec 2026 (~16:35 WITA) — smoke-test fix
- Found: stored `data/evidence.json` (captured 5 Dec 04:06 UTC) predated the matcher wiring, so it had no `matches` array and `npm test` FAILED ("matches missing/not an array"). Live re-collect still blocked from this VM (fetch fails: proxy 403 in the preparation environment).
- Fix: new `src/reseal.mjs` recomputed matches from the SAME stored 50 markets + anchor, recomputed the sha256 over the canonical payload exactly as collect.mjs does, kept capturedAt/anchor unchanged, and marked the pack with `resealedAt` + `resealNote`. Verified: `npm test` → SMOKE OK (50 markets, polymarket+kalshi, slot 477636107, matches=0, flagged=0); hash re-verified independently in Node and Python (utf-8).
- Honest limit: **0 real cross-venue matches / 0 flagged** in the 5 Dec snapshot (top-100-by-volume lists rarely overlap). Matching logic itself is proven on the synthetic 12pp pair. A fresh live collect (wider net / better overlap) should replace this pack before submit — demo currently shows an empty radar on real data.

## 6. Build-out 7 Dec 2026 (~18:40–19:15 WITA) — fresh collect, Kalshi fix, demo, video, repo

- **Egress works from this context.** All three endpoints answer: Polymarket Gamma 200, Kalshi 200, Solana RPC `getSlot` 200 (slot 478,555,460 at probe). The 5–6 Dec "live fetch blocked" problem does not apply here — no drpc fallback needed (drpc free tier rejects Solana: "chain is not available on free plan").
- **Fresh collect sealed 7 Dec 10:39 UTC:** `npm run collect` → **200 markets (100 Polymarket + 100 Kalshi)**, anchor slot **478,556,157**, sha256 `e22ff80c7f558255a59636737085c24afadd286efe3134a6707c80b37cf63dc8`. Hash re-verified by independent recomputation (matches stored value exactly). `npm test` → SMOKE OK.
- **Kalshi feed fix (the important one).** The old collector pulled Kalshi's open-markets feed raw: the first 1,000 rows are ~99% `KXMVECROSSCATEGORY` multi-leg parlay composites whose `title` is a comma-joined leg list and whose `last_price_dollars` is `"0.0000"` / volume null — not individually priced markets, and unmatchable by question text. Paginating the raw feed did not help (3 pages, 3,000 rows, still 0 usable). Fix in `src/collect.mjs` (`fetchKalshiMarkets`): restrict to markets closing ≥ 7 days out via `min_close_ts` — that one filter removes the whole composite flood (page 1: 1,000/1,000 non-composite, 666 priced binary) and leaves real event questions (NATO succession, next Pope, Mars, Fed decisions). Cross-category leftovers and zero-price markets are still skipped defensively, with cursor pagination as fallback.
- **Matches still 0 — verified, not assumed.** With 100 real Kalshi event markets vs 100 Polymarket top-volume markets, the matcher finds **0 matches, 0 flagged**. Diagnosis (`/tmp/diag.mjs`): best Jaccard between the two lists is **0.154** (threshold 0.25) and the closest pairs share only generic words (`before`, `score`, `rushing yards`) across unrelated events. Lowering the threshold would manufacture false matches, so it stays. The demo's "Why zero matches?" card states this openly, and the matcher remains proven on the synthetic 12pp pair.
- **RPC 429 noted.** The public Solana RPC returned HTTP 429 ("Connection rate limits exceeded") once during the evening's repeated calls. `solanaAnchor()` now retries each read up to 4× with backoff; retry logic verified live against the real RPC (slot 478,557,415). The sealed pack is unaffected.
- **Demo updated** (`public/index.html`): summary stat card, honest zero-match explainer, per-market expandable resolution rules + venue link, "Verify this pack" section with the exact recompute command, HTML-escaped rendering.
- **Video built:** `demo-video.mp4` — 108 s, 1280×1000, h264, 2.4 MB, 7 segments, burned-in English captions (no TTS on VM), same stills+captions pattern as the Kiroween video. Frames verified visually (hero, matches, expanded rules, seg-4 caption frame — no clipping). Tooling in `video-build/` (`capture.mjs`, `build.mjs`, frames, segments, captions). Video shows the 10:39 UTC pack (slot 478,556,157); the repo carries the same pack.
- **Repo export ready:** `repo-export/` — clean tree (src, public, tests, data/evidence.json, package.json, README.md, VALIDATION.md, LICENSE MIT, .gitignore), 292K. Verified standalone: `node --check` on all sources, `npm test` SMOKE OK, `npm run probe` green (its Kalshi output itself demonstrates the composite-leg problem). **NOT pushed** — VM has no GitHub credentials; upload to masboy024 via the browser is the main agent's step.
- **Remaining before submit (unchanged):** (1) register on hackathons.solana.com — Masboy's account step; (2) Submit Project with ≥1 link (GitHub repo + live demo + video) before **9 Dec 05:00 WITA**; (3) optional: a final `npm run collect` closer to the deadline to refresh the pack (retry-hardened), then re-copy `data/evidence.json` into `repo-export/`; (4) payout mechanics still UNVERIFIED — re-confirm if the site discloses them post-registration. No money spent; no accounts created; nothing submitted.
