// Side-by-side comparison of two campus areas or two cities (valid-price sales only).
// Its own inputs (mode, A, B) are kept in the URL; it ignores the global filter bar.
window.CT = window.CT || {};
(function (CT) {
  const S = CT.stats, F = CT.fmt, C = CT.charts, ST = CT.state;
  const $ = (id) => document.getElementById(id);
  const DEF = {
    campus: ["University of Illinois Urbana-Champaign", "Purdue University"],
    city: ["Champaign, IL", "Urbana, IL"],
  };
  const METRICS = [
    { key: "median", label: "Median sale price", fmt: F.money, axis: F.moneyShort },
    { key: "n", label: "Number of sales", fmt: F.int, axis: (v) => F.int(Math.round(v)) },
    { key: "dom", label: "Median days on market", fmt: (v) => F.days(v), axis: (v) => String(Math.round(v)) },
    { key: "ppsf", label: "Median price per sq ft", fmt: F.money, axis: (v) => "$" + Math.round(v) },
    { key: "miles", label: "Median miles to campus", fmt: (v) => v.toFixed(1) + " mi", axis: (v) => String(Math.round(v * 10) / 10) },
  ];

  const field = () => (ST.get("cmpmode") === "city" ? "cityState" : "campus");
  const choices = () => (ST.get("cmpmode") === "city" ? CT.data.cities : CT.data.campuses);

  function stats(name) {
    const rs = CT.data.valid.filter((r) => r[field()] === name);
    const dom = rs.filter((r) => r.daysOnMarket != null).map((r) => r.daysOnMarket);
    const ppsf = rs.filter((r) => r.living_area_sqft > 0).map((r) => r.sale_price / r.living_area_sqft);
    return { name, n: rs.length, median: S.median(rs.map((r) => r.sale_price)),
      dom: dom.length ? S.median(dom) : null, nDom: dom.length,
      ppsf: ppsf.length ? S.median(ppsf) : null, nPpsf: ppsf.length,
      miles: S.median(rs.map((r) => r.miles_to_campus)) };
  }

  function fillSelects() {
    for (const [id, key] of [["cmp-a", "cmpa"], ["cmp-b", "cmpb"]]) {
      $(id).innerHTML = choices().map((c) => `<option value="${F.esc(c)}"${c === ST.get(key) ? " selected" : ""}>${F.esc(c)}</option>`).join("");
    }
    $("cmp-a-label").textContent = ST.get("cmpmode") === "city" ? "First city" : "First campus area";
    $("cmp-b-label").textContent = ST.get("cmpmode") === "city" ? "Second city" : "Second campus area";
  }

  function render() {
    const a = stats(ST.get("cmpa")), b = stats(ST.get("cmpb"));
    CT.results.compare = { mode: ST.get("cmpmode"), a, b };
    const cell = (x, m) => (x[m.key] == null ? '<span class="na">n/a</span>' : m.fmt(x[m.key]));
    const diff = (m) => {
      if (a[m.key] == null || b[m.key] == null || a[m.key] === 0) return "";
      const r = (b[m.key] - a[m.key]) / a[m.key];
      return r === 0 ? "same" : F.pctSigned(r);
    };
    $("cmp-table").innerHTML = `<table class="cmp"><thead><tr><th>Measure</th>
        <th class="num"><span class="swatch" style="background:${C.colors.cmpA}"></span> ${F.esc(a.name)}</th>
        <th class="num"><span class="swatch" style="background:${C.colors.cmpB}"></span> ${F.esc(b.name)}</th>
        <th class="num">Second vs first</th></tr></thead><tbody>` +
      METRICS.map((m) => `<tr><td>${m.label}</td><td class="num">${cell(a, m)}</td><td class="num">${cell(b, m)}</td><td class="num">${diff(m)}</td></tr>`).join("") +
      `</tbody></table>`;
    $("cmp-note").textContent = a.name === b.name ? "Both pickers show the same place; choose a different second one to compare." :
      `Valid-price sales only. Days on market uses ${F.int(a.nDom)} and ${F.int(b.nDom)} sales with both dates; price per sq ft uses ${F.int(a.nPpsf)} and ${F.int(b.nPpsf)} sales with a living area above 0.`;

    // one small two-bar chart per measure (each keeps its own unit, so no shared or dual axis)
    METRICS.forEach((m, i) => {
      const el = $("cmp-chart-" + i);
      const vals = [a[m.key], b[m.key]];
      C.make(el, {
        noFit: true,
        title: { text: m.label, left: 4, top: 0, textStyle: { fontFamily: C.fonts.cap, fontSize: 12, fontWeight: 500, color: C.colors.ink, width: el.clientWidth - 16, overflow: "break" } },
        grid: { left: 6, right: 6, top: 34, bottom: 8, containLabel: true },
        xAxis: Object.assign({ type: "category", data: ["First", "Second"] }, C.catAxisStyle, { axisLabel: { show: false } }),
        yAxis: Object.assign({}, C.valueAxisStyle, { type: "value", min: 0, max: (v) => v.max * 1.25, splitNumber: 2,
          axisLabel: Object.assign({}, C.valueAxisStyle.axisLabel, { formatter: m.axis, fontSize: 10, showMaxLabel: false }) }),
        tooltip: C.tooltip((p) => `<b>${F.esc([a, b][p.dataIndex].name)}</b><br>${m.label}: ${vals[p.dataIndex] == null ? "n/a" : m.fmt(vals[p.dataIndex])}`),
        series: [{ type: "bar", barWidth: 30,
          data: vals.map((v, j) => ({ value: v == null ? 0 : v, itemStyle: { color: j ? C.colors.cmpB : C.colors.cmpA, borderRadius: C.rounded(false) } })),
          label: { show: true, position: "top", fontFamily: C.fonts.cap, fontSize: 11, color: C.colors.ink, formatter: (p) => (vals[p.dataIndex] == null ? "n/a" : m.fmt(vals[p.dataIndex])) } }],
      });
    });
  }

  function build() {
    ST.define("cmpmode", "campus", ST.oneOf(["campus", "city"]));
    const valid = (k) => (raw) => (choices().includes(raw) ? raw : undefined);
    ST.define("cmpa", DEF[ST.get("cmpmode")][0], valid("a"));
    ST.define("cmpb", DEF[ST.get("cmpmode")][1], valid("b"));
    // defaults depend on the mode, so the URL writer must compare against the current mode's defaults
    const syncDefaults = () => { ST.defaults.cmpa = DEF[ST.get("cmpmode")][0]; ST.defaults.cmpb = DEF[ST.get("cmpmode")][1]; };
    syncDefaults();

    $("cmp-controls").innerHTML = `
      <fieldset class="ctl seg-ctl"><legend>Compare</legend><div class="seg">
        <label><input type="radio" name="cmpmode" value="campus"${ST.get("cmpmode") === "campus" ? " checked" : ""}><span>Campus areas</span></label>
        <label><input type="radio" name="cmpmode" value="city"${ST.get("cmpmode") === "city" ? " checked" : ""}><span>Cities</span></label>
      </div></fieldset>
      <label class="ctl"><span id="cmp-a-label"></span><select id="cmp-a"></select></label>
      <label class="ctl"><span id="cmp-b-label"></span><select id="cmp-b"></select></label>`;
    $("cmp-charts").innerHTML = METRICS.map((m, i) => `<div class="cmp-chart" id="cmp-chart-${i}" role="img" aria-label="${m.label}"></div>`).join("");
    fillSelects();

    document.querySelectorAll('input[name="cmpmode"]').forEach((r) => r.addEventListener("change", (e) => {
      ST.set("cmpmode", e.target.value);
      syncDefaults();
      ST.set("cmpa", DEF[e.target.value][0]); ST.set("cmpb", DEF[e.target.value][1]);
      fillSelects(); render();
    }));
    $("cmp-a").addEventListener("change", (e) => { ST.set("cmpa", e.target.value); render(); });
    $("cmp-b").addEventListener("change", (e) => { ST.set("cmpb", e.target.value); render(); });
    render();
    CT.onRerender(render);
  }

  CT.compare = { build };
})(window.CT);
