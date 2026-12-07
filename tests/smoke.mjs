// Smoke test: the sealed evidence pack has the shape the demo relies on.
import { readFile } from "node:fs/promises";

const pack = JSON.parse(await readFile(new URL("../data/evidence.json", import.meta.url), "utf8"));
const fail = (msg) => { console.error("SMOKE FAIL:", msg); process.exit(1); };

if (!pack.evidenceHash || pack.evidenceHash.length !== 64) fail("evidenceHash missing/not sha256");
if (!pack.anchor || typeof pack.anchor.slot !== "number") fail("Solana anchor missing");
if (!Array.isArray(pack.markets) || pack.markets.length === 0) fail("no markets");
const venues = new Set(pack.markets.map((m) => m.venue));
if (!venues.has("polymarket")) fail("no polymarket markets");
for (const m of pack.markets) {
  if (!m.question || m.yesPrice === undefined) fail(`market malformed: ${JSON.stringify(m).slice(0, 120)}`);
}
if (!Array.isArray(pack.matches)) fail("matches missing/not an array");
if (pack.matchCount !== pack.matches.length) fail("matchCount disagrees with matches");
for (const m of pack.matches) {
  if (typeof m.similarity !== "number" || m.similarity < 0 || m.similarity > 1) fail(`bad similarity: ${JSON.stringify(m).slice(0, 120)}`);
  const expectGap = Math.abs(m.polymarketYes - m.kalshiYes) * 100;
  if (Math.abs(m.gapPp - expectGap) > 0.01) fail(`gap math wrong: ${JSON.stringify(m).slice(0, 120)}`);
  const expectSev = m.gapPp >= 10 ? "large" : m.gapPp >= 5 ? "notable" : "small";
  if (m.severity !== expectSev) fail(`severity wrong: ${JSON.stringify(m).slice(0, 120)}`);
  if (m.flagged !== (m.gapPp >= 5)) fail(`flagged wrong: ${JSON.stringify(m).slice(0, 120)}`);
  if (!Array.isArray(m.sharedTokens) || m.sharedTokens.length < 2) fail(`sharedTokens too few: ${JSON.stringify(m).slice(0, 120)}`);
}
console.log(`SMOKE OK: ${pack.markets.length} markets, venues=${[...venues].join(",")}, slot=${pack.anchor.slot}, matches=${pack.matches.length}, flagged=${pack.matches.filter((m) => m.flagged).length}`);
