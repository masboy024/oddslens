// Reseal the stored evidence snapshot with cross-venue matches.
//
// The 5 Dec snapshot (data/evidence.json) was captured BEFORE match.mjs was
// wired into the collector, so it has no `matches` array and the smoke test
// fails on it. Live re-collect is blocked from this VM (Polymarket/Kalshi
// fetch fails), so this re-seals the SAME captured markets + anchor with the
// matcher applied — no new data is invented, capturedAt/anchor are kept, and
// the hash is recomputed over the canonical payload exactly as collect.mjs
// does. A fresh live collect should replace this pack as soon as egress
// works again (see NOTES below in the output log).
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { matchMarkets } from "./match.mjs";

const url = new URL("../data/evidence.json", import.meta.url);
const pack = JSON.parse(await readFile(url, "utf8"));
const { capturedAt, anchor, markets } = pack;
const matches = matchMarkets(
  markets.filter((m) => m.venue === "polymarket"),
  markets.filter((m) => m.venue === "kalshi"),
);
const canonical = JSON.stringify({ capturedAt, anchor, markets, matches });
const evidenceHash = createHash("sha256").update(canonical).digest("hex");
const resealed = {
  capturedAt, anchor, evidenceHash,
  marketCount: markets.length,
  matchCount: matches.length,
  flaggedCount: matches.filter((m) => m.flagged).length,
  matches, markets,
  resealedAt: new Date().toISOString(),
  resealNote: "matches computed from the stored 5 Dec snapshot; live re-collect blocked from this VM, replace with a fresh collect when egress works",
};
await writeFile(url, JSON.stringify(resealed, null, 2));
console.log(`Resealed ${markets.length} markets (captured ${capturedAt}, slot ${anchor.slot})`);
console.log(`matches: ${matches.length} cross-venue, ${resealed.flaggedCount} flagged (gap >= 5pp)`);
console.log(`evidence sha256: ${evidenceHash}`);
