// Graded questions. Each entry is one report section; js/main.js builds the section for it.
// To add a question later (Q7, Q8, ...), append an object with the same shape:
//   { id, label, title, question,
//     compute(data)            -> plain result object (numbers only, no HTML)
//     answer(result)           -> HTML for the written answer
//     chart(result, el)        -> draws the ECharts chart into el
//     caption(result)          -> HTML caption under the chart
//     table(result)            -> { head: [...], rows: [[...], ...], hl: [rowIndex...], hl2: [...] } }
// compute() works on CT.data (rows kept in memory), so filters can later pass a subset.
window.CT = window.CT || {};
(function (CT) {
  const S = CT.stats, F = CT.fmt, C = CT.charts;
  const col = C.colors;
  const strong = (names) => F.list(names.map((n) => "<strong>" + F.esc(n) + "</strong>"));
  const low = (names) => F.list(names.map((n) => '<span class="low">' + F.esc(n) + "</span>"));
  const key = (color, label) => `<span class="key"><span class="swatch" style="background:${color}"></span>${label}</span>`;
  const rowsHeight = (n, per = 30, extra = 120) => Math.max(360, n * per + extra) + "px";

  const Q = [];

  // ------------------------------------------------------------------ Q1
  Q.push({
    id: "q1", label: "Q1",
    title: "Which city has the highest median sale price?",
    question: "Median sale price of each city, valid prices only ($10,000 to $5,000,000).",
    compute(d) {
      const g = S.groupBy(d.valid, "cityState");
      const list = [...g].map(([city, rs]) => ({ city, median: S.median(rs.map((r) => r.sale_price)), n: rs.length }))
        .sort((a, b) => b.median - a.median);
      const top = S.argBest(list, (x) => x.median, "max").map((x) => x.city);
      const bottom = S.argBest(list, (x) => x.median, "min").map((x) => x.city);
      return { list, top, bottom, nRows: d.valid.length };
    },
    answer(r) {
      const t = r.list[0], b = r.list[r.list.length - 1], second = r.list.find((x) => !r.top.includes(x.city));
      return `<p>${strong(r.top)} ${r.top.length > 1 ? "have" : "has"} the highest median sale price,
        <strong>${F.money(t.median)}</strong> (${F.int(t.n)} sales). Next is ${F.esc(second.city)} at ${F.money(second.median)}.</p>
        <p>The lowest is ${F.list(r.bottom.map(F.esc))} at ${F.money(b.median)}, so the most expensive city's typical home costs
        ${(t.median / b.median).toFixed(1)} times as much as the cheapest city's.</p>`;
    },
    chart(r, el) {
      el.style.height = rowsHeight(r.list.length, 28);
      C.make(el, {
        title: C.title("Median sale price by city", `Valid prices only · ${F.int(r.nRows)} sales · sorted high to low`),
        grid: { left: 10, right: 90, top: 60, bottom: 46, containLabel: true },
        xAxis: Object.assign({}, C.valueAxisStyle, { type: "value", axisLabel: Object.assign({}, C.valueAxisStyle.axisLabel, { formatter: F.moneyShort }) },
          C.axisName("Median sale price (US dollars)"), { nameGap: 28 }),
        yAxis: Object.assign({ type: "category", inverse: true, data: r.list.map((x) => x.city) }, C.catAxisStyle),
        tooltip: C.tooltip((p) => `<b>${p.name}</b><br>Median sale price: ${F.money(p.value)}<br>Sales: ${F.int(r.list[p.dataIndex].n)}`),
        series: [{
          type: "bar", barWidth: "62%",
          data: r.list.map((x) => ({ value: x.median, itemStyle: { color: r.top.includes(x.city) ? col.accent : col.quiet, borderRadius: C.rounded(true) } })),
          label: { show: true, position: "right", fontFamily: C.fonts.cap, fontSize: 11, color: col.ink, formatter: (p) => F.money(p.value) },
        }],
      });
    },
    caption: (r) => `${key(col.accent, "Highest median")}${key(col.quiet, "Other cities")} City = city and state together. Median of sales from $10,000 to $5,000,000.`,
    table: (r) => ({
      head: ["Rank", "City", "Median sale price", "Sales"],
      rows: r.list.map((x, i) => [i + 1, x.city, F.money(x.median), F.int(x.n)]),
      num: [0, 2, 3], hl: r.list.map((x, i) => (r.top.includes(x.city) ? i : -1)).filter((i) => i >= 0),
    }),
  });

  // ------------------------------------------------------------------ Q2
  Q.push({
    id: "q2", label: "Q2",
    title: "Where is the mean furthest above the median?",
    question: "All rows, no price rule. Gap = (mean − median) ÷ median, for every city.",
    compute(d) {
      const g = S.groupBy(d.rows, "cityState");
      const list = [...g].map(([city, rs]) => {
        const p = rs.map((r) => r.sale_price);
        const mean = S.mean(p), median = S.median(p);
        return { city, mean, median, gap: (mean - median) / median, n: rs.length };
      }).sort((a, b) => b.gap - a.gap);
      const top = S.argBest(list, (x) => x.gap, "max").map((x) => x.city);
      // Look at the actual extreme sales in the top city.
      const detail = top.map((city) => {
        const rs = g.get(city).slice().sort((a, b) => b.sale_price - a.sale_price);
        const p = rs.map((r) => r.sale_price);
        const row = list.find((x) => x.city === city);
        const withoutTop = S.mean(p.slice(1));
        const validP = rs.filter((r) => r.validPrice).map((r) => r.sale_price);
        return {
          city, top5: rs.slice(0, 5).map((r) => ({ price: r.sale_price, address: r.address_street, date: r.sale_date })),
          meanWithoutTop: withoutTop, medianWithoutTop: S.median(p.slice(1)), gapWithoutTop: (withoutTop - row.median) / row.median,
          topShareOfTotal: p[0] / S.sum(p), topVsMedian: p[0] / row.median,
          over5m: p.filter((x) => x > CT.rules.PRICE_MAX).length, under10k: p.filter((x) => x < CT.rules.PRICE_MIN).length,
          lowest: p[p.length - 1], meanValid: S.mean(validP),
        };
      });
      return { list, top, detail, nRows: d.rows.length };
    },
    answer(r) {
      const t = r.list[0], x = r.detail[0];
      const s = x.top5[0];
      return `<p>${strong(r.top)} ${r.top.length > 1 ? "have" : "has"} the largest gap: the mean sale price is
        <strong>${F.money(t.mean)}</strong> and the median is <strong>${F.money(t.median)}</strong>, so the mean sits
        <strong>${F.pct(t.gap)}</strong> above the median. Next is ${F.esc(r.list[1].city)} at ${F.pct(r.list[1].gap)}.</p>
        <p><em>Why:</em> one extreme sale. ${F.esc(s.address)} in ${F.esc(x.city)} sold for ${F.money(s.price)} on ${s.date},
        ${Math.round(x.topVsMedian)} times the city's median and ${F.pct(x.topShareOfTotal)} of the value of all ${F.int(t.n)} sales there.
        That single sale lifts the mean from ${F.money(x.meanWithoutTop)} to ${F.money(t.mean)}; without it the gap would be ${F.pct(x.gapWithoutTop)}.
        The next largest sales were ${x.top5.slice(1, 4).map((y) => F.money(y.price)).join(", ")}. Removing that sale ${x.medianWithoutTop === t.median ? `leaves the median unchanged at ${F.money(t.median)}` : `moves the median only from ${F.money(t.median)} to ${F.money(x.medianWithoutTop)}`}, because a median ignores how extreme the top sale is.</p>`;
    },
    chart(r, el) {
      el.style.height = rowsHeight(r.list.length, 28, 140);
      const cities = r.list.map((x) => x.city);
      const isTop = (c) => r.top.includes(c);
      const maxV = Math.max(...r.list.map((x) => x.mean));
      C.make(el, {
        title: C.title("Mean vs median sale price by city", `All ${F.int(r.nRows)} rows, no price rule · sorted by gap`),
        legend: { top: 44, right: 10, textStyle: { fontFamily: C.fonts.cap, fontSize: 11, color: col.ink }, data: ["Mean", "Median"] },
        grid: { left: 10, right: 70, top: 80, bottom: 46, containLabel: true },
        xAxis: Object.assign({}, C.valueAxisStyle, { type: "value", min: 0, max: Math.ceil(maxV / 100000) * 100000,
          axisLabel: Object.assign({}, C.valueAxisStyle.axisLabel, { formatter: F.moneyShort }) },
          C.axisName("Sale price (US dollars)", "Sale price ($)"), { nameGap: 28 }),
        yAxis: Object.assign({ type: "category", inverse: true, data: cities,
          axisLabel: Object.assign({}, C.catAxisStyle.axisLabel, { formatter: (c) => c + "  " + F.pct(r.list[cities.indexOf(c)].gap) }) }, C.catAxisStyle),
        tooltip: C.tooltip((p) => {
          const x = r.list[p.dataIndex];
          return `<b>${x.city}</b><br>Mean: ${F.money(x.mean)}<br>Median: ${F.money(x.median)}<br>Gap: ${F.pct(x.gap)} of the median<br>Sales: ${F.int(x.n)}`;
        }),
        series: [
          // invisible base + thin connector from median to mean
          { type: "bar", stack: "gap", silent: true, barWidth: 3, itemStyle: { color: "transparent" }, data: r.list.map((x) => Math.min(x.mean, x.median)) },
          { type: "bar", stack: "gap", silent: true, barWidth: 3, data: r.list.map((x) => ({ value: Math.abs(x.mean - x.median), itemStyle: { color: isTop(x.city) ? col.accent : col.connector } })) },
          { name: "Median", type: "scatter", symbol: "diamond", symbolSize: 12,
            itemStyle: { color: col.surface, borderColor: col.ink2, borderWidth: 2 },
            data: r.list.map((x) => ({ value: [x.median, x.city], itemStyle: isTop(x.city) ? { borderColor: col.accent } : undefined })) },
          { name: "Mean", type: "scatter", symbol: "circle", symbolSize: 12,
            itemStyle: { color: col.ink2, borderColor: col.surface, borderWidth: 2 },
            data: r.list.map((x) => ({ value: [x.mean, x.city], itemStyle: isTop(x.city) ? { color: col.accent } : undefined })),
            label: { show: true, position: "right", fontFamily: C.fonts.cap, fontSize: 11, color: col.ink,
              formatter: (p) => (isTop(p.value[1]) ? "+" + F.pct(r.list[p.dataIndex].gap) : "") } },
        ],
      });
    },
    caption: (r) => `${key(col.accent, "Largest gap")} Filled circle = mean, open diamond = median; the gap as a percent of the median is next to each city name. Uses all rows, including the impossible prices, on purpose.`,
    table: (r) => ({
      head: ["City", "Mean", "Median", "Gap", "Sales"],
      rows: r.list.map((x) => [x.city, F.money(x.mean), F.money(x.median), F.pct(x.gap), F.int(x.n)]),
      num: [1, 2, 3, 4], hl: r.list.map((x, i) => (r.top.includes(x.city) ? i : -1)).filter((i) => i >= 0),
    }),
  });

  // ------------------------------------------------------------------ Q3
  Q.push({
    id: "q3", label: "Q3",
    title: "Does the price rule change the ranking by mean price?",
    question: "Cities ranked by mean sale price twice: all rows, then valid prices only. Rank 1 = highest mean.",
    compute(d) {
      const gAll = S.groupBy(d.rows, "cityState"), gVal = S.groupBy(d.valid, "cityState");
      const cities = [...gAll.keys()];
      const mAll = cities.map((c) => S.mean(gAll.get(c).map((r) => r.sale_price)));
      const mVal = cities.map((c) => S.mean((gVal.get(c) || []).map((r) => r.sale_price)));
      const rAll = S.rankDesc(mAll), rVal = S.rankDesc(mVal);
      const list = cities.map((c, i) => ({ city: c, meanAll: mAll[i], meanValid: mVal[i], rankAll: rAll[i], rankValid: rVal[i], change: rAll[i] - rVal[i] }))
        .sort((a, b) => a.rankAll - b.rankAll || a.city.localeCompare(b.city));
      const changed = list.filter((x) => x.change !== 0).sort((a, b) => Math.abs(b.change) - Math.abs(a.change) || a.rankAll - b.rankAll);
      return { list, changed };
    },
    answer(r) {
      if (!r.changed.length) return "<p>No city changes rank.</p>";
      const meanTxt = (x) => x.meanAll === x.meanValid ? `mean unchanged at ${F.money(x.meanAll)}` : `mean ${F.money(x.meanAll)} \u2192 ${F.money(x.meanValid)}`;
      const desc = r.changed.map((x) => `<strong>${F.esc(x.city)}</strong> ${x.change > 0 ? "moves up" : "moves down"}
        ${Math.abs(x.change)} position${Math.abs(x.change) > 1 ? "s" : ""} (#${x.rankAll} \u2192 #${x.rankValid}; ${meanTxt(x)})`);
      const same = r.list.filter((x) => x.change === 0);
      // the unchanged city whose mean moved the most, as an example
      const ex = same.slice().sort((a, b) => Math.abs(b.meanAll - b.meanValid) - Math.abs(a.meanAll - a.meanValid))[0];
      const nOut = CT.data.rows.length - CT.data.valid.length;
      return `<p>${r.changed.length} ${r.changed.length === 1 ? "city changes" : "cities change"} rank: ${F.list(desc)}.
        A city whose own mean does not change can still move because another city passes it.</p>
        <p>The other ${same.length} cities keep their rank, even where the mean moves a lot (${F.esc(ex.city)}:
        ${F.money(ex.meanAll)} \u2192 ${F.money(ex.meanValid)}). The price rule removes ${F.int(nOut)} of ${F.int(CT.data.rows.length)} sales.</p>`;
    },
    chart(r, el) {
      el.style.height = rowsHeight(r.list.length, 30, 110);
      const moved = (x) => x.change !== 0;
      const L = ["All rows", "Valid prices only"];
      C.make(el, {
        title: C.title("Rank by mean sale price: all rows → valid prices", "1 = highest mean · cities that change rank are highlighted"),
        grid: el.clientWidth < 600 ? { left: 122, right: 62, top: 76, bottom: 30 } : { left: 190, right: 190, top: 76, bottom: 30 },
        xAxis: { type: "category", data: L, boundaryGap: false, position: "top", axisLine: { show: false }, axisTick: { show: false },
          axisLabel: { fontFamily: C.fonts.cap, fontSize: 12, color: col.ink2, fontWeight: 500 } },
        yAxis: { type: "value", inverse: true, min: 0.5, max: r.list.length + 0.5, show: false },
        tooltip: C.tooltip((p) => {
          const x = r.list[p.seriesIndex];
          return `<b>${x.city}</b><br>All rows: #${x.rankAll} (mean ${F.money(x.meanAll)})<br>Valid prices: #${x.rankValid} (mean ${F.money(x.meanValid)})<br>` +
            (x.change ? `${x.change > 0 ? "Up" : "Down"} ${Math.abs(x.change)}` : "No change");
        }),
        series: r.list.map((x) => {
          const m = moved(x), c = m ? col.accent : col.quiet;
          const lab = { show: true, fontSize: el.clientWidth < 600 ? 10 : 12, fontFamily: C.fonts.body, color: m ? col.accent : col.ink2, fontWeight: m ? 700 : 400, distance: 8 };
          return {
            type: "line", name: x.city, z: m ? 3 : 2, symbolSize: m ? 9 : 6,
            lineStyle: { width: m ? 3 : 1.5, color: c }, itemStyle: { color: c },
            data: [
              { value: x.rankAll, label: Object.assign({}, lab, { position: "left", formatter: `${x.city}  #${x.rankAll}` }) },
              { value: x.rankValid, label: Object.assign({}, lab, { position: "right",
                formatter: (el.clientWidth < 600 ? `#${x.rankValid}` : `#${x.rankValid}  ${x.city}`) + (m ? (x.change > 0 ? "  \u25b2" : "  \u25bc") + (el.clientWidth < 600 ? "" : x.change > 0 ? " up " : " down ") + Math.abs(x.change) : "")}) },
            ],
          };
        }),
      });
    },
    caption: (r) => `${key(col.accent, "Changes rank")}${key(col.quiet, "Same rank")} Valid prices = $10,000 to $5,000,000. Hover a line for both means.`,
    table: (r) => ({
      head: ["City", "Rank, all rows", "Mean, all rows", "Rank, valid prices", "Mean, valid prices", "Change"],
      rows: r.list.map((x) => [x.city, "#" + x.rankAll, F.money(x.meanAll), "#" + x.rankValid, F.money(x.meanValid), x.change ? (x.change > 0 ? "up " : "down ") + Math.abs(x.change) : "—"]),
      num: [1, 2, 3, 4], hl: r.list.map((x, i) => (x.change ? i : -1)).filter((i) => i >= 0),
    }),
  });

  // ------------------------------------------------------------------ Q4
  Q.push({
    id: "q4", label: "Q4",
    title: "Where did prices rise or fall from 2024 to 2025?",
    question: "Percent change in median sale price by campus area, 2024 to 2025 (year of sale_date, valid prices).",
    compute(d) {
      const g = S.groupBy(d.valid.filter((r) => r.saleYear === 2024 || r.saleYear === 2025), "campus");
      const list = [...g].map(([campus, rs]) => {
        const a = rs.filter((r) => r.saleYear === 2024).map((r) => r.sale_price);
        const b = rs.filter((r) => r.saleYear === 2025).map((r) => r.sale_price);
        const m24 = S.median(a), m25 = S.median(b);
        return { campus, m24, m25, n24: a.length, n25: b.length, change: (m25 - m24) / m24 };
      }).sort((a, b) => b.change - a.change);
      const top = S.argBest(list, (x) => x.change, "max").map((x) => x.campus);
      const down = list.filter((x) => x.change < 0);
      return { list, top, down };
    },
    answer(r) {
      const t = r.list[0];
      const downTxt = r.down.length
        ? `<p>${r.down.length === 1 ? "One campus area" : r.down.length + " campus areas"} had a decrease: ${F.list(r.down.map((x) =>
            `<span class="low">${F.esc(x.campus)}</span> (${F.pctSigned(x.change)}, ${F.money(x.m24)} → ${F.money(x.m25)})`))}.</p>`
        : "<p>No campus area had a decrease.</p>";
      return `<p>${strong(r.top)} had the largest increase: the median sale price rose <strong>${F.pctSigned(t.change)}</strong>,
        from ${F.money(t.m24)} in 2024 to ${F.money(t.m25)} in 2025.</p>${downTxt}`;
    },
    chart(r, el) {
      el.style.height = rowsHeight(r.list.length, 34, 110);
      const ext = Math.max(...r.list.map((x) => Math.abs(x.change)));
      const lim = Math.ceil(ext * 100 / 2) * 2 / 100 + 0.02;
      C.make(el, {
        title: C.title("Change in median sale price, 2024 → 2025", "By campus area · valid prices · year from sale_date"),
        grid: { left: 10, right: 60, top: 62, bottom: 46, containLabel: true },
        xAxis: Object.assign({}, C.valueAxisStyle, { type: "value", min: -lim, max: lim,
          axisLabel: Object.assign({}, C.valueAxisStyle.axisLabel, { formatter: (v) => F.pctSigned(v, 0) }) },
          C.axisName("Percent change in median sale price", "Change in median price (%)"), { nameGap: 28 }),
        yAxis: Object.assign({ type: "category", inverse: true, data: r.list.map((x) => x.campus), axisLine: { show: false } }, {
          axisTick: { show: false }, axisLabel: C.catAxisStyle.axisLabel }),
        tooltip: C.tooltip((p) => {
          const x = r.list[p.dataIndex];
          return `<b>${x.campus}</b><br>2024 median: ${F.money(x.m24)} (${F.int(x.n24)} sales)<br>2025 median: ${F.money(x.m25)} (${F.int(x.n25)} sales)<br>Change: ${F.pctSigned(x.change)}`;
        }),
        series: [{
          type: "bar", barWidth: "60%",
          data: r.list.map((x) => ({ value: x.change, itemStyle: {
            color: r.top.includes(x.campus) ? col.accent : x.change < 0 ? col.accent2 : col.quiet,
            borderRadius: x.change < 0 ? [4, 0, 0, 4] : [0, 4, 4, 0] },
            label: { position: x.change < 0 ? "left" : "right" } })),
          label: { show: true, fontFamily: C.fonts.cap, fontSize: 11, color: col.ink, formatter: (p) => F.pctSigned(p.value),
            position: "right" },
          markLine: { silent: true, symbol: "none", lineStyle: { color: col.zero, type: "solid" }, label: { show: false }, data: [{ xAxis: 0 }] },
        }],
      });
    },
    caption: (r) => `${key(col.accent, "Largest increase")}${key(col.quiet, "Other increases")}${key(col.accent2, "Decrease")} Hover a bar for both medians and the number of sales in each year.`,
    table: (r) => ({
      head: ["Campus area", "2024 median", "2024 sales", "2025 median", "2025 sales", "Change"],
      rows: r.list.map((x) => [x.campus, F.money(x.m24), F.int(x.n24), F.money(x.m25), F.int(x.n25), F.pctSigned(x.change)]),
      num: [1, 2, 3, 4, 5],
      hl: r.list.map((x, i) => (r.top.includes(x.campus) ? i : -1)).filter((i) => i >= 0),
      hl2: r.list.map((x, i) => (x.change < 0 ? i : -1)).filter((i) => i >= 0),
    }),
  });

  // ------------------------------------------------------------------ Q5
  Q.push({
    id: "q5", label: "Q5",
    title: "Where do homes sell fastest and slowest?",
    question: "Median days on market (contract_date − list_date) by campus area, valid prices, rows with both dates.",
    compute(d) {
      const used = d.valid.filter((r) => r.daysOnMarket != null);
      const g = S.groupBy(used, "campus");
      const list = [...g].map(([campus, rs]) => Object.assign({ campus }, S.boxStats(rs.map((r) => r.daysOnMarket))))
        .sort((a, b) => b.median - a.median || a.campus.localeCompare(b.campus));
      const slow = S.argBest(list, (x) => x.median, "max").map((x) => x.campus);
      const fast = S.argBest(list, (x) => x.median, "min").map((x) => x.campus);
      return { list, slow, fast, nUsed: used.length, nValid: d.valid.length };
    },
    answer(r) {
      const s = r.list.find((x) => x.campus === r.slow[0]), f = r.list.find((x) => x.campus === r.fast[0]);
      return `<p>Slowest: ${strong(r.slow)}, with a median of <strong>${F.days(s.median)}</strong> on market
        (${F.int(s.n)} sales; half took between ${F.days(s.q1)} and ${F.days(s.q3)}).</p>
        <p>Fastest: ${r.fast.length > 1 ? `a ${r.fast.length}-way tie between ` : ""}${low(r.fast)}, ${r.fast.length > 1 ? "each" : ""} with a median of
        <span class="low">${F.days(f.median)}</span>.</p>
        <p>Based on the ${F.int(r.nUsed)} valid-price sales (of ${F.int(r.nValid)}) that have both a list date and a contract date.
        Sales without a listing are left out, not counted as zero days.</p>`;
    },
    chart(r, el) {
      el.style.height = rowsHeight(r.list.length, 38, 120);
      const color = (c) => (r.slow.includes(c) ? col.accent : r.fast.includes(c) ? col.accent2 : col.neutral);
      const fill = (c) => (r.slow.includes(c) ? col.accentFill : r.fast.includes(c) ? col.accent2Fill : col.neutralFill);
      const maxHi = Math.max(...r.list.map((x) => x.hi));
      C.make(el, {
        title: C.title("Days on market by campus area", "Box = middle half of sales, line = median, whiskers = 1.5 × IQR · outliers not drawn"),
        grid: { left: 10, right: 120, top: 66, bottom: 46, containLabel: true },
        xAxis: Object.assign({}, C.valueAxisStyle, { type: "value", min: 0, max: Math.ceil(maxHi / 20) * 20 },
          C.axisName("Days from list date to contract date (days)", "Days on market (days)"), { nameGap: 28 }),
        yAxis: Object.assign({ type: "category", inverse: true, data: r.list.map((x) => x.campus) }, C.catAxisStyle),
        tooltip: C.tooltip((p) => {
          const x = r.list[p.dataIndex];
          return `<b>${x.campus}</b><br>Median: ${F.days(x.median)}<br>Middle half: ${F.days(x.q1)} to ${F.days(x.q3)}<br>` +
            `Whiskers: ${F.days(x.lo)} to ${F.days(x.hi)}<br>Longest: ${F.days(x.max)} (${F.int(x.outliers)} outliers not drawn)<br>Sales: ${F.int(x.n)}`;
        }),
        series: [
          { type: "boxplot", boxWidth: [10, 22],
            data: r.list.map((x) => ({ value: [x.lo, x.q1, x.median, x.q3, x.hi],
              itemStyle: { color: fill(x.campus), borderColor: color(x.campus), borderWidth: r.slow.includes(x.campus) || r.fast.includes(x.campus) ? 2 : 1.2 } })) },
          { type: "scatter", symbolSize: 0, silent: true, tooltip: { show: false },
            data: r.list.map((x) => [x.hi, x.campus]),
            label: { show: true, position: "right", fontFamily: C.fonts.cap, fontSize: 11, color: col.ink,
              formatter: (p) => "median " + F.days(r.list[p.dataIndex].median) } },
        ],
      });
    },
    caption: (r) => `${key(col.accent, "Slowest (highest median)")}${key(col.accent2, "Fastest (lowest median)")}${key(col.neutral, "Others")} Sorted by median. Uses only sales with both dates; a blank date is unknown, not zero.`,
    table: (r) => ({
      head: ["Campus area", "Median days", "25th pct", "75th pct", "Sales used"],
      rows: r.list.map((x) => [x.campus, F.num1(x.median), F.num1(x.q1), F.num1(x.q3), F.int(x.n)]),
      num: [1, 2, 3, 4],
      hl: r.list.map((x, i) => (r.slow.includes(x.campus) ? i : -1)).filter((i) => i >= 0),
      hl2: r.list.map((x, i) => (r.fast.includes(x.campus) ? i : -1)).filter((i) => i >= 0),
    }),
  });

  // ------------------------------------------------------------------ Q6
  Q.push({
    id: "q6", label: "Q6",
    title: "Where is the property tax burden highest?",
    question: "Total tax burden = sum of annual tax ÷ sum of sale price, by campus area.",
    compute(d) {
      const used = d.rows.filter(CT.rules.isUsableTax);
      const g = S.groupBy(used, "campus");
      const list = [...g].map(([campus, rs]) => {
        const tax = S.sum(rs.map((r) => r.tax_annual_amount)), price = S.sum(rs.map((r) => r.sale_price));
        return { campus, tax, price, burden: tax / price, n: rs.length };
      }).sort((a, b) => b.burden - a.burden);
      const hi = S.argBest(list, (x) => x.burden, "max").map((x) => x.campus);
      const lo = S.argBest(list, (x) => x.burden, "min").map((x) => x.campus);
      return { list, hi, lo, nUsed: used.length, nValid: d.valid.length };
    },
    answer(r) {
      const h = r.list[0], l = r.list[r.list.length - 1];
      return `<p>Highest: ${strong(r.hi)}, where annual property tax adds up to <strong>${F.pct(h.burden, 2)}</strong> of sale prices
        (about ${F.money(h.burden * 100000)} a year per $100,000 of home).</p>
        <p>Lowest: ${low(r.lo)} at <span class="low">${F.pct(l.burden, 2)}</span> (about ${F.money(l.burden * 100000)} per $100,000).
        The highest is ${(h.burden / l.burden).toFixed(1)} times the lowest.</p>
        <p>Based on ${F.int(r.nUsed)} of the ${F.int(r.nValid)} valid-price sales: those with a tax amount above $0 and below 10% of the sale price.</p>`;
    },
    chart(r, el) {
      el.style.height = rowsHeight(r.list.length, 34, 110);
      C.make(el, {
        title: C.title("Property tax burden by campus area", "Sum of annual tax ÷ sum of sale price · sorted high to low"),
        grid: { left: 10, right: 70, top: 62, bottom: 46, containLabel: true },
        xAxis: Object.assign({}, C.valueAxisStyle, { type: "value", min: 0,
          axisLabel: Object.assign({}, C.valueAxisStyle.axisLabel, { formatter: (v) => F.pct(v, 1) }) },
          C.axisName("Annual property tax as a share of sale price", "Tax as % of sale price"), { nameGap: 28 }),
        yAxis: Object.assign({ type: "category", inverse: true, data: r.list.map((x) => x.campus) }, C.catAxisStyle),
        tooltip: C.tooltip((p) => {
          const x = r.list[p.dataIndex];
          return `<b>${x.campus}</b><br>Tax burden: ${F.pct(x.burden, 2)}<br>Total tax: ${F.money(x.tax)}<br>Total sale price: ${F.money(x.price)}<br>Sales used: ${F.int(x.n)}`;
        }),
        series: [{
          type: "bar", barWidth: "60%",
          data: r.list.map((x) => ({ value: x.burden, itemStyle: { borderRadius: C.rounded(true),
            color: r.hi.includes(x.campus) ? col.accent : r.lo.includes(x.campus) ? col.accent2 : col.quiet } })),
          label: { show: true, position: "right", fontFamily: C.fonts.cap, fontSize: 11, color: col.ink, formatter: (p) => F.pct(p.value, 2) },
        }],
      });
    },
    caption: (r) => `${key(col.accent, "Highest")}${key(col.accent2, "Lowest")}${key(col.quiet, "Others")} Rows used: valid price, tax above $0 and below 10% of the sale price.`,
    table: (r) => ({
      head: ["Campus area", "Tax burden", "Total annual tax", "Total sale price", "Sales used"],
      rows: r.list.map((x) => [x.campus, F.pct(x.burden, 2), F.money(x.tax), F.money(x.price), F.int(x.n)]),
      num: [1, 2, 3, 4],
      hl: r.list.map((x, i) => (r.hi.includes(x.campus) ? i : -1)).filter((i) => i >= 0),
      hl2: r.list.map((x, i) => (r.lo.includes(x.campus) ? i : -1)).filter((i) => i >= 0),
    }),
  });

  CT.questions = Q;
})(window.CT);
