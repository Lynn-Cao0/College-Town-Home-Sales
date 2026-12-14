// Shared chart styling and helpers for Apache ECharts.
window.CT = window.CT || {};
(function (CT) {
  // Chart colors come from the CSS palette (css/style.css), so charts use exactly the page's colors.
  // The same `colors` object is refilled in place when the theme changes; CT.rerender() then redraws.
  const FROM_CSS = {
    accent: "--accent", accent2: "--accent-2", accentFill: "--accent-soft", accent2Fill: "--accent-2-soft",
    quiet: "--neutral", neutral: "--neutral-strong", neutralFill: "--neutral-soft",
    connector: "--neutral", hist: "--neutral", bar: "--neutral-strong", zero: "--ink-2",
    cmpA: "--accent", cmpB: "--accent-2",
    ink: "--ink", ink2: "--ink-2", grid: "--grid", axis: "--axis", surface: "--surface", tipBorder: "--line", page: "--page",
  };
  const colors = {};
  function setPalette() {
    const cs = getComputedStyle(document.documentElement);
    for (const k in FROM_CSS) colors[k] = cs.getPropertyValue(FROM_CSS[k]).trim();
    return colors;
  }
  setPalette();
  const fonts = {
    head: "Fraunces, Georgia, serif",
    body: "'Source Sans 3', 'Segoe UI', sans-serif",
    cap: "'IBM Plex Mono', ui-monospace, monospace",
  };

  const charts = [];
  window.addEventListener("resize", () => charts.forEach((c) => c.resize()));

  // On narrow screens, wrap long category names (campus areas) instead of letting them run into the bars.
  function fitNarrow(el, option) {
    if (el.clientWidth >= 600 || option.noFit) return;
    const y = option.yAxis;
    if (y && y.type === "category") {
      y.axisLabel = Object.assign({}, y.axisLabel, { width: Math.round(el.clientWidth * 0.36), overflow: "break", fontSize: 11, lineHeight: 13 });
      // long names wrap onto up to 3 lines: give every row enough height so wrapped labels never overlap
      const need = (y.data || []).length * 44 + 170;
      if (el.clientHeight < need) el.style.height = need + "px";
    }
    if (option.title) option.title.textStyle = Object.assign({}, option.title.textStyle, { fontSize: 15, width: el.clientWidth - 40, overflow: "break" });
    if (option.title && option.title.subtext) option.title.subtextStyle = Object.assign({}, option.title.subtextStyle, { width: el.clientWidth - 40, overflow: "break" });
    const x = option.xAxis;
    for (const ax of [x, y]) if (ax && ax.nameShort) ax.name = ax.nameShort;
    // value axis: at most ~3 ticks, so tick labels never run together
    if (x && x.type === "value" && x.interval == null) {
      const nums = [];
      for (const s of option.series || []) for (const d of s.data || []) {
        const v = d != null && typeof d === "object" && !Array.isArray(d) ? d.value : d;
        (Array.isArray(v) ? v : [v]).forEach((n) => { if (typeof n === "number" && isFinite(n)) nums.push(n); });
      }
      if (typeof x.max === "number") nums.push(x.max);
      if (typeof x.min === "number") nums.push(x.min);
      if (nums.length) {
        const range = Math.max(...nums, 0) - Math.min(...nums, 0);
        const raw = range / 2.5, p10 = Math.pow(10, Math.floor(Math.log10(raw || 1)));
        x.interval = [1, 2, 2.5, 5, 10].map((m) => m * p10).find((st) => st >= raw) || 10 * p10;
        // snap fixed axis ends to whole ticks so the last label is not an odd value like 180
        if (typeof x.max === "number") x.max = Math.ceil(x.max / x.interval - 1e-9) * x.interval;
        if (typeof x.min === "number") x.min = Math.floor(x.min / x.interval + 1e-9) * x.interval;
      }
    }
    // many category labels on a narrow x axis (e.g. 12 months): tilt them so they never touch
    if (x && x.type === "category" && (x.data || []).length > 6) x.axisLabel = Object.assign({}, x.axisLabel, { rotate: 45, fontSize: 11 });
    if (x && x.type === "value") { x.splitNumber = 3; x.axisLabel = Object.assign({}, x.axisLabel, { hideOverlap: true }); }
    if (option.grid) option.grid.top = (option.grid.top || 60) + 30;
  }

  function make(el, option) {
    fitNarrow(el, option);
    let chart = echarts.getInstanceByDom(el);
    if (chart) chart.resize();
    else { chart = echarts.init(el, null, { renderer: "canvas" }); charts.push(chart); }
    delete option.noFit;
    chart.setOption(Object.assign({
      textStyle: { fontFamily: fonts.body, color: colors.ink },
      animationDuration: 600,
    }, option), true);   // true = replace the previous option entirely
    return chart;
  }

  const title = (text, sub) => ({
    text, subtext: sub || "", left: 8, top: 0,
    textStyle: { fontFamily: fonts.head, fontSize: 17, fontWeight: 600, color: colors.ink },
    subtextStyle: { fontFamily: fonts.cap, fontSize: 11, color: colors.ink2 },
  });

  // `short` is used on narrow screens, where a long axis title would be cut off.
  const axisName = (name, short) => ({
    name, nameShort: short, nameLocation: "middle",
    nameTextStyle: { fontFamily: fonts.cap, fontSize: 12, color: colors.ink2 },
  });

  // Built on each use so they always carry the current theme's colors.
  const axisStyles = {
    get valueAxisStyle() {
      return { axisLine: { show: false }, axisTick: { show: false },
        splitLine: { lineStyle: { color: colors.grid } },
        axisLabel: { color: colors.ink2, fontFamily: fonts.cap, fontSize: 11 } };
    },
    get catAxisStyle() {
      return { axisLine: { lineStyle: { color: colors.axis } }, axisTick: { show: false },
        axisLabel: { color: colors.ink, fontFamily: fonts.body, fontSize: 13, interval: 0 } };
    },
  };

  // Tooltips match the site: body font, palette colors, 6px radius, the page's shadow.
  const tooltip = (formatter, extra) => Object.assign({
    trigger: "item", confine: true, formatter,
    backgroundColor: colors.surface, borderColor: colors.tipBorder, borderWidth: 1, padding: [8, 12],
    textStyle: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.ink },
    extraCssText: "border-radius:6px;box-shadow:var(--shadow);font-variant-numeric:tabular-nums;",
  }, extra || {});

  const rounded = (horizontal) => (horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]);

  CT.charts = { make, title, axisName, tooltip, colors, fonts, rounded, setPalette };
  Object.defineProperty(CT.charts, "valueAxisStyle", { get: () => axisStyles.valueAxisStyle });
  Object.defineProperty(CT.charts, "catAxisStyle", { get: () => axisStyles.catAxisStyle });

  // Everything that draws a chart registers a redraw function here; the theme toggle calls them all.
  const renderers = [];
  CT.onRerender = (fn) => renderers.push(fn);
  CT.rerender = () => renderers.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
})(window.CT);
