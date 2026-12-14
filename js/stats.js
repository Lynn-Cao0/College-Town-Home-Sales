// Small statistics helpers. Medians average the two middle values (same as pandas);
// quantiles use linear interpolation (pandas default).
window.CT = window.CT || {};
(function (CT) {
  const sorted = (xs) => Float64Array.from(xs).sort();

  function quantile(xs, p) {
    const s = xs instanceof Float64Array ? xs : sorted(xs);
    if (!s.length) return NaN;
    const pos = (s.length - 1) * p, lo = Math.floor(pos), hi = Math.ceil(pos);
    return s[lo] + (s[hi] - s[lo]) * (pos - lo);
  }
  const median = (xs) => quantile(xs, 0.5);
  const sum = (xs) => { let t = 0; for (const x of xs) t += x; return t; };
  const mean = (xs) => (xs.length ? sum(xs) / xs.length : NaN);

  // Group rows by key(row) -> Map(key -> array of rows)
  function groupBy(rows, key) {
    const m = new Map();
    for (const r of rows) {
      const k = typeof key === "function" ? key(r) : r[key];
      if (k == null) continue;
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(r);
    }
    return m;
  }

  // Every key whose value equals the max (or min): ties are all reported.
  function argBest(entries, value, which) {
    const vals = entries.map(value);
    const target = which === "min" ? Math.min(...vals) : Math.max(...vals);
    return entries.filter((e, i) => vals[i] === target);
  }

  // Rank 1 = highest. Ties share the lowest rank number ("min" method).
  function rankDesc(values) {
    return values.map((v) => 1 + values.filter((w) => w > v).length);
  }

  // Box-plot summary: whiskers at the most extreme points within 1.5 x IQR.
  function boxStats(xs) {
    const s = sorted(xs);
    const q1 = quantile(s, 0.25), q2 = quantile(s, 0.5), q3 = quantile(s, 0.75);
    const iqr = q3 - q1, loFence = q1 - 1.5 * iqr, hiFence = q3 + 1.5 * iqr;
    let lo = s[0], hi = s[s.length - 1];
    for (const v of s) { if (v >= loFence) { lo = v; break; } }
    for (let i = s.length - 1; i >= 0; i--) { if (s[i] <= hiFence) { hi = s[i]; break; } }
    return { n: s.length, min: s[0], max: s[s.length - 1], q1, median: q2, q3, lo, hi,
             outliers: s.filter((v) => v < lo || v > hi).length };
  }

  CT.stats = { quantile, median, mean, sum, groupBy, argBest, rankDesc, boxStats };
})(window.CT);
