// OddsLens collector — fetches live prediction-market data from public,
// keyless APIs (Polymarket Gamma + Kalshi), normalizes it into one schema,
// and seals each snapshot as an "evidence pack": SHA-256 of the canonical
// payload + the Solana slot/blockhash at capture time (public RPC, read-only).
//
// Usage: node src/collect.mjs [limit]
// Output: data/evidence.json
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { matchMarkets } from "./match.mjs";

const LIMIT = Number(process.argv[2] || 100); // wide net: top-volume lists on the
// two venues rarely overlap at 25, and matches are the point of the radar.
const GAMMA = "https://gamma-api.polymarket.com/markets";
const KALSHI = "https://api.elections.kalshi.com/trade-api/v2/markets";
const SOLANA_RPC = "https://api.mainnet-beta.solana.com";

async function getJSON(url, opts) {
  const res = await fetch(url, opts);
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.json();
}

function normalizePolymarket(m) {
  let prices = [];
  try { prices = JSON.parse(m.outcomePrices || "[]").map(Number); } catch {}
  return {
    venue: "polymarket",
    id: m.id,
    question: m.question,
    yesPrice: prices[0] ?? null,
    volume: Number(m.volume || 0),
    liquidity: Number(m.liquidity || 0),
    endDate: m.endDate || null,
    resolutionSource: m.resolutionSource || "",
    rulesText: (m.description || "").slice(0, 2000),
    url: m.slug ? `https://polymarket.com/event/${m.slug}` : null,
  };
}

function normalizeKalshi(m) {
  return {
    venue: "kalshi",
    id: m.ticker,
    question: m.title || m.ticker,
    yesPrice: m.last_price_dollars != null ? Number(m.last_price_dollars) : null,
    volume: Number(m.volume || 0),
    liquidity: Number(m.liquidity_dollars || 0),
    endDate: m.close_time || null,
    resolutionSource: "Kalshi rulebook / exchange determination",
    rulesText: (m.rules_primary || "").slice(0, 2000),
    url: m.event_ticker ? `https://kalshi.com/markets/${m.event_ticker}` : null,
  };
}

async function fetchKalshiMarkets(limit) {
  // Kalshi's open-markets feed is flooded with KXMVECROSSCATEGORY multi-leg
  // parlay composites: their `title` is a comma-joined leg list, and they
  // carry last_price_dollars "0.0000" / volume null — not individually priced
  // markets. They are also almost all same-day sports legs. Restrict to
  // markets closing at least 7 days out (min_close_ts): that single filter
  // removes the whole composite flood (page 1: 1000/1000 non-composite,
  // 666 priced binary) and leaves real event questions that can actually
  // overlap with Polymarket. Skip any zero-price market that remains, and
  // paginate with the cursor until we have `limit` genuinely priced binary
  // markets.
  const minCloseTs = Math.floor(Date.now() / 1000) + 7 * 24 * 3600;
  const out = [];
  let cursor = null;
  let pages = 0;
  while (out.length < limit && pages < 6) {
    const url = `${KALSHI}?limit=1000&status=open&min_close_ts=${minCloseTs}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`;
    const data = await getJSON(url);
    pages++;
    for (const m of data.markets || []) {
      if (m.market_type !== "binary" || !m.title) continue;
      if ((m.event_ticker || "").startsWith("KXMVECROSSCATEGORY")) continue;
      const price = m.last_price_dollars != null ? Number(m.last_price_dollars) : null;
      if (price == null || price <= 0) continue;
      out.push(m);
      if (out.length >= limit) break;
    }
    cursor = data.cursor;
    if (!cursor) break;
  }
  return out;
}

async function solanaAnchor() {
  // The public RPC rate-limits bursts (HTTP 429 seen 7 Dec evening after
  // repeated calls): retry each read a few times with backoff instead of
  // failing the whole collect on one throttled response.
  const body = (method, params = []) =>
    JSON.stringify({ jsonrpc: "2.0", id: 1, method, params });
  async function rpcWithRetry(method) {
    let lastErr;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const res = await fetch(SOLANA_RPC, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: body(method),
        });
        const data = await res.json();
        if (data?.result !== undefined && data?.result !== null) return data;
        lastErr = new Error(`${method} -> HTTP ${res.status}: ${JSON.stringify(data).slice(0, 200)}`);
      } catch (e) { lastErr = e; }
      await new Promise(r => setTimeout(r, 1500 * (attempt + 1)));
    }
    throw lastErr;
  }
  const slotRes = await rpcWithRetry("getSlot");
  const bhRes = await rpcWithRetry("getLatestBlockhash");
  return {
    slot: slotRes.result,
    blockhash: bhRes?.result?.value?.blockhash || null,
  };
}

const [polyRaw, kalshiRaw, anchor] = await Promise.all([
  getJSON(`${GAMMA}?limit=${LIMIT}&active=true&closed=false&order=volume&ascending=false`),
  fetchKalshiMarkets(LIMIT),
  solanaAnchor(),
]);

const markets = [
  ...polyRaw.map(normalizePolymarket),
  ...kalshiRaw.map(normalizeKalshi),
];

const capturedAt = new Date().toISOString();
const matches = matchMarkets(
  markets.filter((m) => m.venue === "polymarket"),
  markets.filter((m) => m.venue === "kalshi"),
);
const canonical = JSON.stringify({ capturedAt, anchor, markets, matches });
const evidenceHash = createHash("sha256").update(canonical).digest("hex");

const pack = { capturedAt, anchor, evidenceHash, marketCount: markets.length, matchCount: matches.length, flaggedCount: matches.filter((m) => m.flagged).length, matches, markets };
await mkdir(new URL("../data/", import.meta.url), { recursive: true });
await writeFile(new URL("../data/evidence.json", import.meta.url), JSON.stringify(pack, null, 2));
console.log(`OddsLens: sealed ${markets.length} markets at Solana slot ${anchor.slot}`);
console.log(`matches: ${matches.length} cross-venue, ${pack.flaggedCount} flagged (gap >= 5pp)`);
console.log(`evidence sha256: ${evidenceHash}`);
