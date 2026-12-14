// Global filter bar, key numbers and the Explore section (chart + sortable table).
// These filters affect ONLY the key numbers and the Explore section. Q1–Q10 never read them.
window.CT = window.CT || {};
(function (CT) {
  const S = CT.stats, F = CT.fmt, C = CT.charts, ST = CT.state;
  const $ = (id) => document.getElementById(id);

  const FEATURES = [["garage", "has_garage", "Garage"], ["basement", "has_basement", "Basement"], ["fireplace", "has_fireplace", "Fireplace"]];
  const BEDS = [["all", "All"], ["1", "1"], ["2", "2"], ["3", "3"], ["4", "4"], ["5plus", "5+"]];
  const YEARS = ["2023", "2024", "2025", "2026"];

  const COLS = [
    { key: "city", label: "City", num: false, fmt: (v) => F.esc(v) },
    { key: "n", label: "Sales", num: true, fmt: F.int },
    { key: "median", label: "Median sale price", num: true, fmt: F.money },
    { key: "mean", label: "Mean sale price", num: true, fmt: F.money },
    { key: "dom", label: "Median days on market", num: true, fmt: (v) => F.days(v) },
    { key: "ppsf", label: "Median price per sq ft", num: true, fmt: (v) => F.money(v) },
    { key: "miles", label: "Median miles to campus", num: true, fmt: (v) => v.toFixed(1) },
  ];

  let area = null;  // living-area extent and slider stops

  // ---------- filtering ----------
  function featureMatch(v, want) {
    if (want === "any") return true;
    if (want === "unknown") return v == null;       // blank = unknown, never "no"
    return v === (want === "yes" ? 1 : 0);
  }

  const num = (s) => (s === "" || s == null || isNaN(Number(s)) ? null : Number(s));

  function areaBounds() {
    const lo = num(ST.get("amin")), hi = num(ST.get("amax"));
    const min = lo == null ? area.min : lo, max = hi == null ? area.max : hi;
    return { min, max, narrowed: min > area.min || max < area.max };
  }

  function filtered() {
    const g = (k) => ST.get(k);
    const campus = g("campus"), city = g("city"), year = g("year"), beds = g("beds");
    const pmin = num(g("pmin")), pmax = num(g("pmax"));
    const a = areaBounds();
    const feats = FEATURES.map(([k, col]) => [col, g(k)]);
    return CT.data.valid.filter((r) => {            // valid-price scope always applies
      if (campus !== "all" && r.campus !== campus) return false;
      if (city !== "all" && r.cityState !== city) return false;
      if (year !== "all" && r.saleYear !== Number(year)) return false;
      if (beds !== "all") {
        if (r.beds == null) return false;
        if (beds === "5plus" ? r.beds < 5 : r.beds !== Number(beds)) return false;
      }
      if (pmin != null && r.sale_price < pmin) return false;
      if (pmax != null && r.sale_price > pmax) return false;
      if (a.narrowed && (r.living_area_sqft == null || r.living_area_sqft < a.min || r.living_area_sqft > a.max)) return false;
      for (const [col, want] of feats) if (!featureMatch(r[col], want)) return false;
      return true;
    });
  }

  function keyNumbers(rows) {
    const dom = rows.filter((r) => r.daysOnMarket != null).map((r) => r.daysOnMarket);
    const ppsf = rows.filter((r) => r.living_area_sqft > 0).map((r) => r.sale_price / r.living_area_sqft);
    return {
      n: rows.length,
      median: S.median(rows.map((r) => r.sale_price)),
      dom: dom.length ? S.median(dom) : null, nDom: dom.length,
      ppsf: ppsf.length ? S.median(ppsf) : null, nPpsf: ppsf.length,
    };
  }

  function byCity(rows) {
    return [...S.groupBy(rows, "cityState")].map(([city, rs]) => {
      const p = rs.map((r) => r.sale_price);
      const dom = rs.filter((r) => r.daysOnMarket != null).map((r) => r.daysOnMarket);
      const ppsf = rs.filter((r) => r.living_area_sqft > 0).map((r) => r.sale_price / r.living_area_sqft);
      return { city, n: rs.length, median: S.median(p), mean: S.mean(p),
        dom: dom.length ? S.median(dom) : null, ppsf: ppsf.length ? S.median(ppsf) : null,
        miles: S.median(rs.map((r) => r.miles_to_campus)) };
    });
  }

  // ---------- rendering ----------
  // Three distinct icons: unsorted (both arrows, quiet), ascending (one up arrow), descending (one down arrow).
  const SORT_PATHS = {
    none: '<path d="M5 1 L9 6 H1 Z"/><path d="M5 13 L1 8 H9 Z"/>',
    asc: '<path d="M5 1 L9 6 H6.3 V13 H3.7 V6 H1 Z"/>',
    desc: '<path d="M5 13 L9 8 H6.3 V1 H3.7 V8 H1 Z"/>',
  };
  const sortIcon = (state) => `<svg class="sort-icon ${state}" viewBox="0 0 10 14" width="10" height="14" aria-hidden="true">${SORT_PATHS[state]}</svg>`;

  function renderTable(list) {
    const key = ST.get("sort"), dir = ST.get("dir");
    const col = COLS.find((c) => c.key === key) || COLS[2];
    const sgn = dir === "asc" ? 1 : -1;
    list.sort((a, b) => {
      const x = a[col.key], y = b[col.key];
      if (x == null && y == null) return a.city.localeCompare(b.city);
      if (x == null) return 1;                // unknowns always last
      if (y == null) return -1;
      if (!col.num) return sgn * x.localeCompare(y);
      return sgn * (x - y) || a.city.localeCompare(b.city);
    });
    const head = COLS.map((c) => {
      const st = c.key === col.key ? dir : "none";
      const aria = st === "asc" ? "ascending" : st === "desc" ? "descending" : "none";
      const hint = st === "none" ? "Sort by " + c.label.toLowerCase() : "Sorted " + aria + " by " + c.label.toLowerCase() + ". Click to reverse.";
      return `<th scope="col" class="${c.num ? "num" : ""}" aria-sort="${aria}"><button type="button" data-sort="${c.key}" title="${hint}">${c.label}${sortIcon(st)}</button></th>`;
    }).join("");
    const body = list.map((r) => "<tr>" + COLS.map((c) =>
      `<td class="${(c.num ? "num" : "") + (c.key === col.key ? " sorted" : "")}">${r[c.key] == null ? '<span class="na">n/a</span>' : c.fmt(r[c.key])}</td>`).join("") + "</tr>").join("");
    $("explore-table").innerHTML = `<table class="sortable"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
  }

  function renderChart(list) {
    const el = $("explore-chart");
    const sorted = list.slice().sort((a, b) => b.median - a.median);
    el.style.height = Math.max(240, sorted.length * 28 + 120) + "px";
    C.make(el, {
      title: C.title("Median sale price by city, filtered sales", describeFilters()),
      grid: { left: 10, right: 90, top: 64, bottom: 46, containLabel: true },
      xAxis: Object.assign({}, C.valueAxisStyle, { type: "value",
        axisLabel: Object.assign({}, C.valueAxisStyle.axisLabel, { formatter: F.moneyShort }) },
        C.axisName("Median sale price (US dollars)"), { nameGap: 28 }),
      yAxis: Object.assign({ type: "category", inverse: true, data: sorted.map((x) => x.city) }, C.catAxisStyle),
      tooltip: C.tooltip((p) => `<b>${p.name}</b><br>Median sale price: ${F.money(p.value)}<br>Sales: ${F.int(sorted[p.dataIndex].n)}`),
      series: [{ type: "bar", barWidth: "62%", barMaxWidth: 26,
        data: sorted.map((x) => ({ value: x.median, itemStyle: { color: C.colors.bar, borderRadius: C.rounded(true) } })),
        label: { show: true, position: "right", fontFamily: C.fonts.cap, fontSize: 11, color: C.colors.ink, formatter: (p) => F.money(p.value) } }],
    });
    el.style.display = "";
  }

  function describeFilters() {
    const parts = [];
    const g = (k) => ST.get(k);
    if (g("campus") !== "all") parts.push(g("campus"));
    if (g("city") !== "all") parts.push(g("city"));
    if (g("year") !== "all") parts.push(g("year"));
    if (g("beds") !== "all") parts.push((g("beds") === "5plus" ? "5+" : g("beds")) + " bed");
    const pmin = num(g("pmin")), pmax = num(g("pmax"));
    if (pmin != null || pmax != null) parts.push((pmin != null ? F.money(pmin) : "any") + "–" + (pmax != null ? F.money(pmax) : "any"));
    const a = areaBounds();
    if (a.narrowed) parts.push(F.int(a.min) + "–" + F.int(a.max) + " sq ft");
    for (const [k, , label] of FEATURES) if (g(k) !== "any") parts.push(label + ": " + g(k)[0].toUpperCase() + g(k).slice(1));
    return parts.length ? parts.join(" · ") : "No filters: all valid-price sales";
  }

  const listeners = [];
  const notify = () => listeners.forEach((fn) => fn());

  function update() {
    notify();
    const rows = filtered();
    const k = keyNumbers(rows);
    CT.results.explore = { key: k, filters: describeFilters() };
    const stat = (v, l) => `<div class="stat"><div class="v">${v}</div><div class="l">${l}</div></div>`;
    const results = $("explore-results"), placeholder = $("explore-empty-results");
    if (!rows.length) {
      // Nothing matches: one friendly message instead of cards full of "$0" or "NaN", and no empty chart or table.
      $("key-numbers").innerHTML = F.emptyState(F.esc(describeFilters()),
        "Try widening the price or living-area range, choosing <b>All</b> for a filter, or press <b>Reset filters</b>.");
      results.classList.add("hidden");
      placeholder.classList.remove("hidden");
      return;
    }
    $("key-numbers").innerHTML =
      stat(F.int(k.n), "sales") +
      stat(F.money(k.median), "median sale price") +
      stat(k.dom != null ? F.days(k.dom) : "n/a", `median days on market (${F.int(k.nDom)} with both dates)`) +
      stat(k.ppsf != null ? F.money(k.ppsf) : "n/a", `median price per sq ft (${F.int(k.nPpsf)} with living area)`);
    placeholder.classList.add("hidden");
    results.classList.remove("hidden");
    const list = byCity(rows);
    renderChart(list);
    renderTable(list);
  }

  // ---------- living-area dual slider ----------
  function buildStops(min, max) {
    const stops = [];
    for (let v = min; v < 5000; v += 100) stops.push(v);
    for (let v = 5000; v < 10000; v += 250) stops.push(v);
    for (const v of [10000, 12500, 15000, 20000, 30000, 50000, 75000, 100000]) if (v < max) stops.push(v);
    stops.push(max);
    return stops;
  }
  const nearestStop = (v) => {
    let best = 0;
    area.stops.forEach((s, i) => { if (Math.abs(s - v) < Math.abs(area.stops[best] - v)) best = i; });
    return best;
  };

  function syncSlider() {
    const a = areaBounds();
    const lo = $("f-area-lo"), hi = $("f-area-hi");
    lo.value = nearestStop(a.min); hi.value = nearestStop(a.max);
    const n = area.stops.length - 1;
    $("f-area-fill").style.left = (lo.value / n * 100) + "%";
    $("f-area-fill").style.right = (100 - hi.value / n * 100) + "%";
    $("f-area-note").textContent = a.narrowed ? "Sales with no living area recorded are excluded." :
      "Full range: sales with no living area recorded are included.";
  }

  // ---------- controls ----------
  function selectHtml(id, label, opts, value) {
    return `<label class="ctl"><span>${label}</span><select id="${id}">${opts.map(([v, t]) =>
      `<option value="${F.esc(v)}"${String(v) === String(value) ? " selected" : ""}>${F.esc(t)}</option>`).join("")}</select></label>`;
  }

  // Any / Yes / No / Unknown as a segmented control (radio buttons, so arrow keys move between options).
  function segHtml(key, label, opts, value) {
    return `<fieldset class="ctl seg-ctl"><legend>${label}</legend><div class="seg">${opts.map(([v, t]) =>
      `<label><input type="radio" name="f-${key}" value="${v}"${v === value ? " checked" : ""}><span>${t}</span></label>`).join("")}</div></fieldset>`;
  }

  function build() {
    const d = CT.data;
    const la = d.valid.map((r) => r.living_area_sqft).filter((v) => v != null);
    area = { min: Math.min(...la), max: Math.max(...la) };
    area.stops = buildStops(area.min, area.max);

    // register every setting (values come from the URL when present)
    ST.define("campus", "all", ST.oneOf(["all", ...d.campuses]));
    ST.define("city", "all", ST.oneOf(["all", ...d.cities]));
    ST.define("year", "all", ST.oneOf(["all", ...YEARS]));
    ST.define("beds", "all", ST.oneOf(BEDS.map((b) => b[0])));
    ST.define("pmin", "", ST.number);
    ST.define("pmax", "", ST.number);
    ST.define("amin", String(area.min), ST.number);
    ST.define("amax", String(area.max), ST.number);
    for (const [k] of FEATURES) ST.define(k, "any", ST.oneOf(["any", "yes", "no", "unknown"]));
    ST.define("sort", "median", ST.oneOf(COLS.map((c) => c.key)));
    ST.define("dir", "desc", ST.oneOf(["asc", "desc"]));

    const feat = [["any", "Any"], ["yes", "Yes"], ["no", "No"], ["unknown", "Unknown"]];
    $("filter-bar").innerHTML = `
      <button type="button" class="btn filter-toggle" id="f-toggle" aria-expanded="false" aria-controls="filter-body"><span id="f-toggle-text">Show filters</span><svg class="chev" viewBox="0 0 12 8" width="12" height="8" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m1 1.5 5 5 5-5"/></svg></button>
      <div id="filter-body">
      <div class="filter-grid">
        ${selectHtml("f-campus", "Campus area", [["all", "All"], ...d.campuses.map((c) => [c, c])], ST.get("campus"))}
        ${selectHtml("f-city", "City", [["all", "All"], ...d.cities.map((c) => [c, c])], ST.get("city"))}
        ${selectHtml("f-year", "Year of sale", [["all", "All"], ...YEARS.map((y) => [y, y])], ST.get("year"))}
        ${selectHtml("f-beds", "Bedrooms", BEDS, ST.get("beds"))}
        <div class="ctl"><span>Sale price ($, inclusive)</span>
          <div class="pair"><input id="f-pmin" type="number" min="0" step="1000" placeholder="No min" aria-label="Minimum sale price" value="${F.esc(ST.get("pmin"))}">
          <span>to</span><input id="f-pmax" type="number" min="0" step="1000" placeholder="No max" aria-label="Maximum sale price" value="${F.esc(ST.get("pmax"))}"></div></div>
        <div class="ctl ctl-wide"><span>Living area (sq ft, inclusive)</span>
          <div class="dual" id="f-area-dual">
            <div class="track"></div><div class="fill" id="f-area-fill"></div>
            <input type="range" id="f-area-lo" min="0" max="${area.stops.length - 1}" step="1" aria-label="Minimum living area">
            <input type="range" id="f-area-hi" min="0" max="${area.stops.length - 1}" step="1" aria-label="Maximum living area">
          </div>
          <div class="pair"><input id="f-amin" type="number" min="${area.min}" max="${area.max}" step="50" aria-label="Minimum living area" value="${F.esc(ST.get("amin"))}">
          <span>to</span><input id="f-amax" type="number" min="${area.min}" max="${area.max}" step="50" aria-label="Maximum living area" value="${F.esc(ST.get("amax"))}"></div>
          <small id="f-area-note" class="note"></small></div>
        <div class="feat-row">${FEATURES.map(([k, , label]) => segHtml(k, label, feat, ST.get(k))).join("")}</div>
      </div>
      <div class="filter-actions">
        <button type="button" id="f-reset" class="btn"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>Reset filters</button>
        <button type="button" id="copy-link" class="btn btn-primary"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"/></svg>Copy link</button>
        <span id="copy-status" class="copy-status" role="status" aria-live="polite"></span>
        <small class="note">The scope of $10,000 to $5,000,000 always applies. These filters do not change Q1–Q10.</small>
      </div>
      </div>`;
    $("f-toggle").addEventListener("click", () => {
      const open = $("filter-bar").classList.toggle("open");
      $("f-toggle").setAttribute("aria-expanded", String(open));
      $("f-toggle-text").textContent = open ? "Hide filters" : "Show filters";
    });

    const bindSelect = (id, key) => $(id).addEventListener("change", (e) => { ST.set(key, e.target.value); update(); });
    bindSelect("f-campus", "campus"); bindSelect("f-city", "city"); bindSelect("f-year", "year"); bindSelect("f-beds", "beds");
    for (const [k] of FEATURES) document.querySelectorAll(`input[name="f-${k}"]`).forEach((r) =>
      r.addEventListener("change", (e) => { if (e.target.checked) { ST.set(k, e.target.value); update(); } }));
    const bindNumber = (id, key, after) => $(id).addEventListener("input", (e) => { ST.set(key, e.target.value.trim()); if (after) after(); update(); });
    bindNumber("f-pmin", "pmin"); bindNumber("f-pmax", "pmax");
    bindNumber("f-amin", "amin", syncSlider); bindNumber("f-amax", "amax", syncSlider);

    // slider -> number boxes
    const slide = (which) => (e) => {
      const lo = $("f-area-lo"), hi = $("f-area-hi");
      if (Number(lo.value) > Number(hi.value)) { if (which === "lo") lo.value = hi.value; else hi.value = lo.value; }
      const v = area.stops[Number(e.target.value)];
      $(which === "lo" ? "f-amin" : "f-amax").value = v;
      ST.set(which === "lo" ? "amin" : "amax", String(v));
      syncSlider(); update();
    };
    $("f-area-lo").addEventListener("input", slide("lo"));
    $("f-area-hi").addEventListener("input", slide("hi"));

    $("f-reset").addEventListener("click", () => {
      for (const k of ["campus", "city", "year", "beds", "pmin", "pmax", "amin", "amax", "garage", "basement", "fireplace"]) ST.set(k, ST.defaults[k]);
      for (const [id, k] of [["f-campus", "campus"], ["f-city", "city"], ["f-year", "year"], ["f-beds", "beds"], ["f-pmin", "pmin"], ["f-pmax", "pmax"],
        ["f-amin", "amin"], ["f-amax", "amax"]]) $(id).value = ST.get(k);
      for (const [k] of FEATURES) document.querySelectorAll(`input[name="f-${k}"]`).forEach((r) => { r.checked = r.value === ST.get(k); });
      syncSlider(); update();
    });

    let copyTimer;
    $("copy-link").addEventListener("click", async () => {
      ST.writeUrl();
      const url = location.href, status = $("copy-status");
      let ok = true;
      try { await navigator.clipboard.writeText(url); }
      catch (e) { ok = false; window.prompt("Copy this link:", url); }
      status.innerHTML = ok ? '<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m4 12 5 5L20 6"/></svg>Link copied' : "";
      status.classList.toggle("show", ok);
      clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { status.classList.remove("show"); }, 2200);
    });

    // table header clicks: first click sorts (text A→Z, numbers high→low), second click reverses
    $("explore-table").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-sort]");
      if (!b) return;
      const k = b.dataset.sort;
      if (ST.get("sort") === k) ST.set("dir", ST.get("dir") === "asc" ? "desc" : "asc");
      else { ST.set("sort", k); ST.set("dir", k === "city" ? "asc" : "desc"); }
      update();
      const again = $("explore-table").querySelector(`button[data-sort="${k}"]`);
      if (again) again.focus();
    });

    syncSlider();
    update();
    CT.onRerender(update);
  }

  // Used by the map: set the campus-area filter exactly as the dropdown would.
  function setCampus(v) {
    ST.set("campus", v);
    $("f-campus").value = v;
    update();
  }

  CT.filters = { build, update, filtered, setCampus, onChange: (fn) => listeners.push(fn), area: () => area };
})(window.CT);
