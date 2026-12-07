// OddsLens data-source probe — proves the three public endpoints this
// project depends on are reachable from this machine with no API keys.
// Run: npm run probe
const g = await fetch("https://gamma-api.polymarket.com/markets?limit=3&active=true&closed=false&order=volume&ascending=false");
const gm = await g.json();
console.log("POLYMARKET status", g.status, "markets:", gm.length);
for (const m of gm) console.log(" -", m.question, "| prices:", m.outcomePrices, "| vol:", Math.round(m.volume), "| liq:", Math.round(m.liquidity));

const k = await fetch("https://api.elections.kalshi.com/trade-api/v2/markets?limit=200&status=open");
const km = await k.json();
const binaries = (km.markets || []).filter((m) => m.market_type === "binary" && m.title);
console.log("KALSHI status", k.status, "markets:", km.markets?.length, "binary:", binaries.length);
for (const m of binaries.slice(0, 3)) console.log(" -", m.title, "| last:", m.last_price_dollars, "| close:", m.close_time);

const r = await fetch("https://api.mainnet-beta.solana.com", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getSlot" }),
});
console.log("SOLANA RPC:", r.status, JSON.stringify(await r.json()));
