// Insights: P1 (data quality, every number computed here from the data) and P2 (working with a coding agent).
window.CT = window.CT || {};
(function (CT) {
  const S = CT.stats, F = CT.fmt, C = CT.charts, R = CT.rules;
  const $ = (id) => document.getElementById(id);
  const CITY = "Athens, GA";

  function compute(d) {
    const meansBy = (rows) => {
      const g = S.groupBy(rows, "cityState");
      return new Map([...g].map(([c, rs]) => [c, S.mean(rs.map((r) => r.sale_price))]));
    };
    const rankOf = (means, city) => 1 + [...means.values()].filter((v) => v > means.get(city)).length;

    const all = d.rows.map((r) => r.sale_price);
    const under = d.rows.filter((r) => r.sale_price < R.PRICE_MIN), over = d.rows.filter((r) => r.sale_price > R.PRICE_MAX);
    const cityAll = d.rows.filter((r) => r.cityState === CITY).sort((a, b) => b.sale_price - a.sale_price);
    const top = cityAll[0];
    const cityWithout = cityAll.slice(1);
    const cityValid = cityAll.filter((r) => r.validPrice);

    const mAll = meansBy(d.rows);
    const mWithout = new Map(mAll); mWithout.set(CITY, S.mean(cityWithout.map((r) => r.sale_price)));
    const mValid = meansBy(d.valid);

    const scen = (rows, means) => {
      const p = rows.map((r) => r.sale_price);
      const mean = S.mean(p), median = S.median(p);
      return { n: rows.length, mean, median, gap: (mean - median) / median, rank: rankOf(means, CITY) };
    };
    const gapsAll = [...S.groupBy(d.rows, "cityState")].map(([c, rs]) => {
      const p = rs.map((r) => r.sale_price); return { c, gap: (S.mean(p) - S.median(p)) / S.median(p) };
    });
    return {
      n: d.rows.length, nValid: d.valid.length, removed: d.rows.length - d.valid.length,
      under: under.length, under1k: under.filter((r) => r.sale_price < 1000).length, over: over.length,
      min: Math.min(...all), max: Math.max(...all), median: S.median(all), nCities: mAll.size,
      top: { price: top.sale_price, address: top.address_street, date: top.sale_date },
      cityOutside: cityAll.length - cityValid.length,
      largestGap: S.argBest(gapsAll, (x) => x.gap, "max").map((x) => x.c),
      all: scen(cityAll, mAll), without: scen(cityWithout, mWithout), valid: scen(cityValid, mValid),
    };
  }

  function p1Text(r) {
    const a = r.all, w = r.without, v = r.valid;
    return `<p>The dataset has ${F.int(r.n)} sales, but not every recorded price can be a real market price.
      ${F.int(r.under)} sales are below ${F.money(R.PRICE_MIN)} (${F.int(r.under1k)} of them below $1,000, the lowest ${F.money(r.min)}), and
      ${F.int(r.over)} are above ${F.money(R.PRICE_MAX)}, the highest ${F.money(r.max)}. The median sale is ${F.money(r.median)}.</p>
      <p>This site therefore uses only sales from ${F.money(R.PRICE_MIN)} to ${F.money(R.PRICE_MAX)} for every number except Q2, Q3 and Q9.
      The rule removes just ${F.int(r.removed)} rows (${F.pct(r.removed / r.n)} of the data), yet it changes averages a lot.
      ${CITY} shows why. With all rows its mean sale price is ${F.money(a.mean)}; with valid prices only it is ${F.money(v.mean)}.
      ${a.median === v.median ? `Its median does not move at all (${F.money(a.median)} either way).` : `Its median hardly moves (${F.money(a.median)} to ${F.money(v.median)}).`} Most of the difference is one sale:
      ${F.esc(r.top.address)}, recorded at ${F.money(r.top.price)} on ${r.top.date}, ${Math.round(r.top.price / a.median)} times the city's median.
      That single row lifts ${CITY} from rank ${w.rank} to rank ${a.rank} of ${r.nCities} cities by mean price, and stretches its
      mean-above-median gap from ${F.pct(w.gap)} to ${F.pct(a.gap)}${r.largestGap.includes(CITY) ? ", the largest of any city" : ""}.</p>
      <p>The lesson: a mean without a price rule is misleading here, and the median is the safer summary.
      The rule filters rows; it never edits them, and the excluded sales stay in the data file.</p>`;
  }

  const P2 = `<p>I did not write any code for this site. I directed a coding agent, Claude Code on the web, with prompts that set the rules,
      listed the questions and said how I would check the work. Then I checked it: every Q1 to Q10 number on the site was compared with
      an independent pandas calculation in <code>scripts/verify_answers.py</code>, and they matched.</p>
      <p>The agent was not perfect, but it caught and logged its own mistakes in <code>AGENT_LOG.md</code>: chart axes without $ signs,
      a sentence saying the median "moves from $370,000 to $370,000", labels overlapping on phones, the Explore chart drawn before it
      was visible, and a first example link that matched 0 sales. Not every problem was in the code: the first push failed with a
      403 error until I installed the Claude GitHub App on the repository.</p>
      <p>In a Jupyter notebook I could have computed the same medians with pandas or SQL, and for a one-off answer that is quick.
      But this site needed things a notebook does badly: a map that filters the page, a two-handle slider, live key numbers and
      links that restore an exact view. Building those by hand would have been much harder.</p>
      <p>I prefer the agent. It is far more efficient, and because the rules live in <code>AGENTS.md</code> and the checks live in a
      script, the whole site can be rebuilt and re-verified at any time.</p>`;

  function table(r) {
    const cols = [["All rows", r.all], [`Without the ${F.money(r.top.price)} sale`, r.without], ["Valid prices only", r.valid]];
    const row = (label, f) => `<tr><td>${label}</td>${cols.map(([, x]) => `<td class="num">${f(x)}</td>`).join("")}</tr>`;
    return `<div class="table-wrap"><table><thead><tr><th>${CITY}</th>${cols.map(([h]) => `<th class="num">${F.esc(h)}</th>`).join("")}</tr></thead><tbody>
      ${row("Sales", (x) => F.int(x.n))}
      ${row("Mean sale price", (x) => F.money(x.mean))}
      ${row("Median sale price", (x) => F.money(x.median))}
      ${row("Mean above median", (x) => F.pct(x.gap))}
      ${row(`Rank by mean (of ${r.nCities})`, (x) => "#" + x.rank)}
      </tbody></table></div>`;
  }

  function chart(r) {
    const el = $("p1-chart");
    const items = [
      { label: "All rows", v: r.all.mean, color: C.colors.accent2 },
      { label: `All rows without the ${F.moneyShort(r.top.price)} sale`, v: r.without.mean, color: C.colors.quiet },
      { label: "Valid prices only", v: r.valid.mean, color: C.colors.accent },
    ];
    el.style.height = "300px";
    C.make(el, {
      title: C.title(`${CITY}: mean sale price under three rules`, `Dashed line = median with all rows (${F.money(r.all.median)})`),
      grid: { left: 10, right: 90, top: 64, bottom: 46, containLabel: true },
      xAxis: Object.assign({}, C.valueAxisStyle, { type: "value", min: 0,
        axisLabel: Object.assign({}, C.valueAxisStyle.axisLabel, { formatter: F.moneyShort }) }, C.axisName("Mean sale price (US dollars)"), { nameGap: 28 }),
      yAxis: Object.assign({ type: "category", inverse: true, data: items.map((x) => x.label) }, C.catAxisStyle),
      tooltip: C.tooltip((p) => `<b>${p.name}</b><br>Mean: ${F.money(p.value)}<br>${F.pct((p.value - r.all.median) / r.all.median)} above the all-rows median`),
      series: [{ type: "bar", barWidth: "55%",
        data: items.map((x) => ({ value: x.v, itemStyle: { color: x.color, borderRadius: C.rounded(true) } })),
        label: { show: true, position: "right", fontFamily: C.fonts.cap, fontSize: 11, color: C.colors.ink, formatter: (p) => F.money(p.value) },
        markLine: { symbol: "none", silent: true, data: [{ xAxis: r.all.median }], lineStyle: { color: C.colors.ink2, type: "dashed" },
          label: { formatter: `median ${F.moneyShort(r.all.median)}`, position: "start", color: C.colors.ink2, fontFamily: C.fonts.cap, fontSize: 10 } } }],
    });
  }

  function build(d) {
    const r = compute(d);
    CT.results.insights = r;
    $("p1-text").innerHTML = p1Text(r);
    $("p1-table").innerHTML = table(r);
    $("p2-text").innerHTML = P2;
    chart(r);
    CT.onRerender(() => chart(r));
  }

  CT.insights = { build };
})(window.CT);
