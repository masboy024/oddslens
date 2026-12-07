// Cross-venue matching for OddsLens.
// The same real-world event is often priced on both Polymarket and Kalshi
// under different wording. Match on normalized question tokens (Jaccard
// similarity) so a price gap between the two venues can be flagged.
const STOPWORDS = new Set(
  "a an the and or of to in on for will be is are was were do does did what when who whom which that this it its by at as from with without vs versus per".split(" ")
);

export function tokens(q) {
  return new Set(
    String(q || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ")
      .filter((t) => t.length >= 3 && !STOPWORDS.has(t))
  );
}

export function matchMarkets(poly, kalshi) {
  const matches = [];
  for (const p of poly) {
    const pt = tokens(p.question);
    if (pt.size < 3 || p.yesPrice == null) continue;
    for (const k of kalshi) {
      if (k.yesPrice == null) continue;
      const kt = tokens(k.question);
      if (kt.size < 3) continue;
      const shared = [...pt].filter((t) => kt.has(t));
      const union = new Set([...pt, ...kt]);
      const similarity = shared.length / union.size;
      if (similarity < 0.25 || shared.length < 2) continue;
      const gapPp = Math.abs(p.yesPrice - k.yesPrice) * 100;
      const severity = gapPp >= 10 ? "large" : gapPp >= 5 ? "notable" : "small";
      matches.push({
        polymarketId: String(p.id), kalshiId: String(k.id),
        polymarketQuestion: p.question, kalshiQuestion: k.question,
        similarity: Number(similarity.toFixed(3)), sharedTokens: shared.sort(),
        polymarketYes: p.yesPrice, kalshiYes: k.yesPrice,
        gapPp: Number(gapPp.toFixed(2)), severity,
        flagged: gapPp >= 5,
      });
    }
  }
  // One best match per Polymarket market, ranked by largest gap first.
  const best = new Map();
  for (const m of matches.sort((a, b) => b.gapPp - a.gapPp)) {
    if (!best.has(m.polymarketId)) best.set(m.polymarketId, m);
  }
  return [...best.values()].sort((a, b) => b.gapPp - a.gapPp);
}
