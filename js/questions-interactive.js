// Q7–Q10: questions with their own inputs. Each reads ONLY its own inputs (never the global filter bar).
// Shape: the same as js/questions.js plus
//   controls: [{ key, label, type: "select" | "number", options(data) -> [[value, text]], def(data), attrs }]
//   compute(data, inputs) gets the current values of its own controls (strings, as typed).
// A result with { empty: "message" } shows the message instead of the chart.
window.CT = window.CT || {};
(function (CT) {
  const S = CT.stats, F = CT.fmt, C = CT.charts, R = CT.rules;
  const col = C.colors;
  const strong = (names) => F.list(names.map((n) => "<strong>" + F.esc(n) + "</strong>"));
  const num = (s) => (s === "" || s == null || isNaN(Number(s)) ? null : Number(s));
  const rowsHeight = (n, per = 28, extra = 120) => Math.max(300, n * per + extra) + "px";
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  // Inclusive price window with the $10,000–$5,000,000 scope always applied on top.
  function scopedRange(minS, maxS) {
    const mn = num(minS), mx = num(maxS);
    return { lo: Math.max(mn == null ? R.PRICE_MIN : mn, R.PRICE_MIN), hi: Math.min(mx == null ? R.PRICE_MAX : mx, R.PRICE_MAX),
      clipped: (mn != null && mn < R.PRICE_MIN) || (mx != null && mx > R.PRICE_MAX) };
  }

  // Horizontal sorted bar per city, with "no sales" rows at the bottom.
  function cityBars(el, list, opts) {
    el.style.height = rowsHeight(list.length);
    const max = Math.max(...list.filter((x) => x.value != null).map((x) => x.value));
    C.make(el, {
      title: C.title(opts.title, opts.sub),
      grid: { left: 10, right: 100, top: 64, bottom: 46, containLabel: true },
      xAxis: Object.assign({}, C.valueAxisStyle, { type: "value", min: 0, max: opts.maxFn ? opts.maxFn(max) : undefined,
        axisLabel: Object.assign({}, C.valueAxisStyle.axisLabel, { formatter: opts.axisFmt }) },
        C.axisName(opts.axis, opts.axisShort), { nameGap: 28 }),
      yAxis: Object.assign({ type: "category", inverse: true, data: list.map((x) => x.city) }, C.catAxisStyle),
      tooltip: C.tooltip((p) => opts.tip(list[p.dataIndex])),
      series: [{
        type: "bar", barWidth: "62%",
        data: list.map((x) => x.value == null
          ? { value: 0, itemStyle: { color: "transparent" }, label: { show: true, position: "insideLeft", color: col.ink2, fontStyle: "italic", formatter: "no sales" } }
          : { value: x.value, itemStyle: { color: opts.isAnswer(x) ? col.accent : col.quiet, borderRadius: C.rounded(true) } }),
        label: { show: true, position: "right", fontFamily: C.fonts.cap, fontSize: 11, color: col.ink,
          formatter: (p) => (list[p.dataIndex].value == null ? "no sales" : opts.label(list[p.dataIndex])) },
      }],
    });
  }

  const Q = [];

  // ------------------------------------------------------------------ Q7
  Q.push({
    id: "q7", label: "Q7",
    title: "For a given number of bedrooms, which city is cheapest?",
    question: "Pick an exact number of bedrooms. Median sale price and number of sales in every city (valid prices).",
    controls: [{ key: "q7beds", label: "Bedrooms (exact)", type: "select", def: () => "3",
      options: (d) => [...new Set(d.valid.map((r) => r.beds).filter((b) => b != null))].sort((a, b) => a - b).map((b) => [String(b), String(b)]) }],
    compute(d, inp) {
      const beds = Number(inp.q7beds);
      const g = S.groupBy(d.valid.filter((r) => r.beds === beds), "cityState");
      const list = d.cities.map((city) => {
        const rs = g.get(city) || [];
        return { city, n: rs.length, value: rs.length ? S.median(rs.map((r) => r.sale_price)) : null };
      });
      const withSales = list.filter((x) => x.n > 0);
      list.sort((a, b) => (a.value == null) - (b.value == null) || a.value - b.value || a.city.localeCompare(b.city));
      if (!withSales.length) return { beds, list, empty: `No valid-price sales have exactly ${beds} bedrooms.` };
      const low = S.argBest(withSales, (x) => x.value, "min").map((x) => x.city);
      return { beds, list, low, nCities: withSales.length, total: S.sum(withSales.map((x) => x.n)) };
    },
    answer(r) {
      if (r.empty) return F.emptyState(r.empty, "Try a different number of bedrooms.");
      const t = r.list[0];
      const none = r.list.filter((x) => x.n === 0).map((x) => x.city);
      return `<p>For homes with exactly <strong>${r.beds}</strong> bedroom${r.beds === 1 ? "" : "s"}, ${strong(r.low)}
        ${r.low.length > 1 ? "tie for" : "has"} the lowest median sale price: <strong>${F.money(t.value)}</strong>
        (${r.low.map((c) => F.sales(r.list.find((x) => x.city === c).n) + (r.low.length > 1 ? " in " + F.esc(c) : "")).join(", ")}).</p>
        <p>${F.int(r.total)} sales with exactly ${r.beds} bedroom${r.beds === 1 ? "" : "s"}, in ${r.nCities} of ${r.list.length} cities.
        ${none.length ? `No sales: ${F.list(none.map(F.esc))}.` : ""}
        ${r.list.some((x) => x.n > 0 && x.n < 10) ? "Medians based on fewer than 10 sales are shaky; check the sales count." : ""}</p>`;
    },
    chart(r, el) {
      cityBars(el, r.list, {
        title: `Median sale price by city, ${r.beds}-bedroom homes`, sub: "Valid prices · sorted low to high · cheapest highlighted",
        axis: "Median sale price (US dollars)", axisFmt: F.moneyShort,
        tip: (x) => `<b>${x.city}</b><br>` + (x.n ? `Median sale price: ${F.money(x.value)}<br>Sales: ${F.int(x.n)}` : "No sales"),
        label: (x) => `${F.money(x.value)} (${F.int(x.n)})`,
        isAnswer: (x) => r.low.includes(x.city),
      });
    },
    caption: () => `<span class="key"><span class="swatch" style="background:${col.accent}"></span>Lowest median</span><span class="key"><span class="swatch" style="background:${col.quiet}"></span>Other cities</span> Label = median sale price (number of sales).`,
    table: (r) => ({
      head: ["City", "Median sale price", "Sales"],
      rows: r.list.map((x) => [x.city, x.n ? F.money(x.value) : "no sales", F.int(x.n)]),
      num: [1, 2], hl: r.low ? r.list.map((x, i) => (r.low.includes(x.city) ? i : -1)).filter((i) => i >= 0) : [],
    }),
  });

  // ------------------------------------------------------------------ Q8
  Q.push({
    id: "q8", label: "Q8",
    title: "In a price range, where do homes go under contract fastest?",
    question: "Type a price range (inclusive). Median days on market (contract date − list date) in every city, rows with both dates.",
    controls: [
      { key: "q8min", label: "Minimum price ($)", type: "number", def: () => "200000", attrs: 'min="0" step="1000"' },
      { key: "q8max", label: "Maximum price ($)", type: "number", def: () => "400000", attrs: 'min="0" step="1000"' },
    ],
    compute(d, inp) {
      const rg = scopedRange(inp.q8min, inp.q8max);
      const rows = d.valid.filter((r) => r.sale_price >= rg.lo && r.sale_price <= rg.hi && r.daysOnMarket != null);
      const g = S.groupBy(rows, "cityState");
      const list = d.cities.map((city) => {
        const rs = g.get(city) || [];
        return { city, n: rs.length, value: rs.length ? S.median(rs.map((r) => r.daysOnMarket)) : null };
      });
      list.sort((a, b) => (a.value == null) - (b.value == null) || a.value - b.value || a.city.localeCompare(b.city));
      const base = { rg, list, nRows: rows.length };
      if (rg.lo > rg.hi) {
        const mn = num(inp.q8min), mx = num(inp.q8max);
        return Object.assign(base, { outOfScope: !(mn != null && mx != null && mn > mx), empty: mn != null && mx != null && mn > mx
          ? "The minimum price is above the maximum."
          : `Valid sale prices run from ${F.money(R.PRICE_MIN)} to ${F.money(R.PRICE_MAX)}, so no sales fall between ${F.money(mn == null ? R.PRICE_MIN : mn)} and ${F.money(mx == null ? R.PRICE_MAX : mx)}.` });
      }
      if (!rows.length) return Object.assign(base, { empty: `No sales from ${F.money(rg.lo)} to ${F.money(rg.hi)} have both a list date and a contract date.` });
      const withSales = list.filter((x) => x.n > 0);
      const fast = S.argBest(withSales, (x) => x.value, "min").map((x) => x.city);
      return Object.assign(base, { fast });
    },
    answer(r) {
      const scope = r.rg.clipped ? ` <em>(the $10,000 to $5,000,000 scope was applied to what you typed)</em>` : "";
      if (r.empty) return F.emptyState(r.empty + (r.outOfScope ? "" : scope), "Widen the price range: lower the minimum or raise the maximum.");
      const t = r.list[0];
      const none = r.list.filter((x) => x.n === 0).map((x) => x.city);
      return `<p>For sales from <strong>${F.money(r.rg.lo)}</strong> to <strong>${F.money(r.rg.hi)}</strong>${scope},
        ${strong(r.fast)} ${r.fast.length > 1 ? `tie for the shortest median time on market, each at` : "has the shortest median time on market:"}
        <strong>${F.days(t.value)}</strong>
        (${r.fast.map((c) => F.sales(r.list.find((x) => x.city === c).n) + (r.fast.length > 1 ? " in " + F.esc(c) : "")).join(", ")}).</p>
        <p>Based on ${F.sales(r.nRows)} in this range with both a list date and a contract date.
        ${none.length ? `No usable sales: ${F.list(none.map(F.esc))}.` : ""}</p>`;
    },
    chart(r, el) {
      cityBars(el, r.list, {
        title: "Median days on market by city", sub: `Sales from ${F.money(r.rg.lo)} to ${F.money(r.rg.hi)} with both dates · fastest highlighted`,
        axis: "Median days from list date to contract date (days)", axisShort: "Median days on market", axisFmt: (v) => v,
        tip: (x) => `<b>${x.city}</b><br>` + (x.n ? `Median days on market: ${F.days(x.value)}<br>Sales used: ${F.int(x.n)}` : "No sales"),
        label: (x) => `${F.days(x.value)} (${F.int(x.n)})`,
        isAnswer: (x) => r.fast.includes(x.city),
      });
    },
    caption: () => `<span class="key"><span class="swatch" style="background:${col.accent}"></span>Shortest median</span><span class="key"><span class="swatch" style="background:${col.quiet}"></span>Other cities</span> Label = median days (number of sales used). A blank date is unknown, not zero.`,
    table: (r) => ({
      head: ["City", "Median days on market", "Sales used"],
      rows: r.list.map((x) => [x.city, x.n ? String(x.value) : "no sales", F.int(x.n)]),
      num: [1, 2], hl: r.fast ? r.list.map((x, i) => (r.fast.includes(x.city) ? i : -1)).filter((i) => i >= 0) : [],
    }),
  });

  // ------------------------------------------------------------------ Q9
  Q.push({
    id: "q9", label: "Q9",
    title: "Which month is busiest?",
    question: "Pick a city and a year. Number of sales closed in each month. Uses all rows with a sale date (no price rule).",
    controls: [
      { key: "q9city", label: "City", type: "select", def: () => "Champaign, IL", options: (d) => d.cities.map((c) => [c, c]) },
      { key: "q9year", label: "Year", type: "select", def: () => "2025",
        options: (d) => [...new Set(d.rows.map((r) => r.saleYear).filter((y) => y != null))].sort().map((y) => [String(y), String(y)]) },
    ],
    compute(d, inp) {
      const city = inp.q9city, year = Number(inp.q9year);
      const counts = new Array(12).fill(0);
      for (const r of d.rows) if (r.sale_date && r.cityState === city && r.saleYear === year) counts[r.saleMonth - 1]++;
      const total = S.sum(counts);
      if (!total) return { city, year, counts, total, empty: `${city} has no sales with a sale date in ${year}.` };
      const best = Math.max(...counts);
      const top = counts.map((c, i) => (c === best ? i : -1)).filter((i) => i >= 0);
      const lastMonth = Math.max(...d.rows.filter((r) => r.saleYear === year).map((r) => r.saleMonth));
      return { city, year, counts, total, best, top, lastMonth };
    },
    answer(r) {
      if (r.empty) return F.emptyState(F.esc(r.empty), "Pick a different city or year.");
      const names = r.top.map((i) => MONTHS[i]);
      const partial = r.lastMonth < 12 ? `<p>The data was collected in March 2026, so ${r.year} only has sales through ${MONTHS[r.lastMonth - 1]}; later months show 0.</p>` : "";
      return `<p>In <strong>${F.esc(r.city)}</strong> in ${r.year}, the busiest month${names.length > 1 ? "s were" : " was"} ${strong(names)}
        with <strong>${F.int(r.best)}</strong> sales${names.length > 1 ? " each" : ""}, out of ${F.int(r.total)} sales that year
        (${F.pct(r.best / r.total)} of the year's sales${names.length > 1 ? " each" : ""}).</p>${partial}`;
    },
    chart(r, el) {
      el.style.height = "400px";
      C.make(el, {
        title: C.title(`Sales per month, ${r.city}, ${r.year}`, "All rows with a sale date · month of sale_date · busiest highlighted"),
        grid: { left: 10, right: 20, top: 64, bottom: 50, containLabel: true },
        xAxis: Object.assign({ type: "category", data: MONTHS.map((m) => m.slice(0, 3)) }, C.catAxisStyle, C.axisName("Month of sale"), { nameGap: 30 }),
        yAxis: Object.assign({}, C.valueAxisStyle, { type: "value", minInterval: 1 }, C.axisName("Number of sales"), { nameGap: 40 }),
        tooltip: C.tooltip((p) => `<b>${MONTHS[p.dataIndex]} ${r.year}</b><br>Sales: ${F.int(p.value)}<br>${F.pct(p.value / r.total)} of the year`),
        series: [{ type: "bar", barWidth: "60%",
          data: r.counts.map((c, i) => ({ value: c, itemStyle: { color: r.top.includes(i) ? col.accent : col.quiet, borderRadius: C.rounded(false) } })),
          label: { show: true, position: "top", fontFamily: C.fonts.cap, fontSize: 11, color: col.ink, formatter: (p) => F.int(p.value) } }],
      });
    },
    caption: () => `<span class="key"><span class="swatch" style="background:${col.accent}"></span>Busiest month</span><span class="key"><span class="swatch" style="background:${col.quiet}"></span>Other months</span> Months with no sales show 0.`,
    table: (r) => ({
      head: ["Month", "Sales"],
      rows: r.counts.map((c, i) => [MONTHS[i], F.int(c)]),
      num: [1], hl: r.top || [],
    }),
  });

  // ------------------------------------------------------------------ Q10
  Q.push({
    id: "q10", label: "Q10",
    title: "On a budget, how far from campus are the homes?",
    question: "Pick a campus area, a maximum budget and a minimum number of bedrooms. Median miles to campus of the valid-price sales that fit.",
    controls: [
      { key: "q10campus", label: "Campus area", type: "select", def: () => "University of Illinois Urbana-Champaign", options: (d) => d.campuses.map((c) => [c, c]) },
      { key: "q10budget", label: "Maximum budget ($)", type: "number", def: () => "300000", attrs: 'min="0" step="10000"' },
      { key: "q10beds", label: "Minimum bedrooms", type: "number", def: () => "3", attrs: 'min="0" step="1"' },
    ],
    compute(d, inp) {
      const campus = inp.q10campus;
      const budgetIn = num(inp.q10budget), minBeds = num(inp.q10beds);
      const budget = Math.min(budgetIn == null ? R.PRICE_MAX : budgetIn, R.PRICE_MAX);
      const rows = d.valid.filter((r) => r.campus === campus && r.sale_price <= budget &&
        r.beds != null && (minBeds == null || r.beds >= minBeds));
      const miles = rows.map((r) => r.miles_to_campus);
      const base = { campus, budget, budgetIn, minBeds, n: rows.length, clipped: budgetIn != null && budgetIn > R.PRICE_MAX };
      if (!rows.length) return Object.assign(base, { empty: `No valid-price sales near ${campus} cost ${F.money(budget)} or less with ${minBeds == null ? "any number of" : minBeds + " or more"} bedrooms.` });
      const median = S.median(miles);
      const width = 0.5, top = Math.ceil(Math.max(...miles) / width) * width || width;
      const bins = [];
      for (let x = 0; x < top - 1e-9; x += width) bins.push({ x0: x, x1: x + width, n: 0 });
      for (const m of miles) bins[Math.min(Math.floor(m / width), bins.length - 1)].n++;
      return Object.assign(base, { median, bins, min: Math.min(...miles), max: Math.max(...miles) });
    },
    answer(r) {
      const scope = r.clipped ? ` <em>(the $5,000,000 scope limit was applied to the budget you typed)</em>` : "";
      if (r.empty) return F.emptyState(F.esc(r.empty) + scope, "Raise the maximum budget or lower the minimum number of bedrooms.");
      return `<p>Near <strong>${F.esc(r.campus)}</strong>, <strong>${F.int(r.n)}</strong> valid-price ${r.n === 1 ? "sale costs" : "sales cost"} ${F.money(r.budget)} or less${scope}
        and ${r.n === 1 ? "has" : "have"} ${r.minBeds == null ? "any number of" : `<strong>${r.minBeds}</strong> or more`} bedrooms.
        Their median distance to campus is <strong>${r.median.toFixed(2)} miles</strong>
        (range ${r.min.toFixed(1)} to ${r.max.toFixed(1)} miles).</p>`;
    },
    chart(r, el) {
      el.style.height = "400px";
      C.make(el, {
        title: C.title(`Miles to campus, ${r.campus}`, `${F.sales(r.n)} at or under ${F.money(r.budget)}, ${r.minBeds == null ? "any" : r.minBeds + "+"} bedrooms · 0.5-mile bins`),
        grid: { left: 10, right: 30, top: 70, bottom: 50, containLabel: true },
        xAxis: Object.assign({}, C.valueAxisStyle, { type: "value", min: 0, max: Math.ceil(r.bins[r.bins.length - 1].x1 / (r.bins.length > 20 ? 2 : 1)) * (r.bins.length > 20 ? 2 : 1), interval: r.bins.length > 20 ? 2 : 1 },
          C.axisName("Straight-line miles to campus"), { nameGap: 30 }),
        yAxis: Object.assign({}, C.valueAxisStyle, { type: "value", minInterval: 1 }, C.axisName("Number of sales"), { nameGap: 40 }),
        tooltip: C.tooltip((p) => (p.seriesType === "custom"
          ? `<b>${r.bins[p.dataIndex].x0.toFixed(1)} to ${r.bins[p.dataIndex].x1.toFixed(1)} miles</b><br>Sales: ${F.int(r.bins[p.dataIndex].n)}`
          : `Median: ${r.median.toFixed(2)} miles`)),
        series: [{
          type: "custom",
          data: r.bins.map((b) => [b.x0, b.x1, b.n]),
          encode: { x: [0, 1], y: 2 },
          renderItem: (params, api) => {
            const a = api.coord([api.value(0), api.value(2)]), b = api.coord([api.value(1), 0]);
            return { type: "rect", shape: { x: a[0] + 1, y: a[1], width: Math.max(b[0] - a[0] - 2, 1), height: b[1] - a[1], r: [3, 3, 0, 0] },
              style: { fill: col.hist } };
          },
          markLine: { symbol: "none", silent: false, data: [{ xAxis: r.median }],
            lineStyle: { color: col.accent, width: 2, type: "solid" },
            label: { formatter: `Median ${r.median.toFixed(2)} mi`, color: col.accent, fontFamily: C.fonts.cap, fontWeight: 600, position: "end" } },
        }],
      });
    },
    caption: () => `<span class="key"><span class="swatch" style="background:${col.hist}"></span>Sales per half-mile</span><span class="key"><span class="swatch" style="background:${col.accent}"></span>Median distance</span> Distance is straight-line miles to the campus landmark, not driving distance.`,
    table: (r) => ({
      head: ["Miles to campus", "Sales"],
      rows: (r.bins || []).map((b) => [`${b.x0.toFixed(1)} to ${b.x1.toFixed(1)}`, F.int(b.n)]),
      num: [1],
    }),
  });

  CT.interactiveQuestions = Q;
})(window.CT);
