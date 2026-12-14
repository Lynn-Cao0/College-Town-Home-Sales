// Shared chart styling and helpers for Apache ECharts.
window.CT = window.CT || {};
(function (CT) {
  // Chart colors for each theme. The same `colors` object is updated in place when the theme changes,
  // so every module that holds a reference to it sees the new values, then CT.rerender() redraws.
  const PALETTES = {
    light: {
      accent: "#1d5fbf", accent2: "#e2611f", quiet: "#c4c9d0", quietUp: "#9dc0ea", quietDown: "#f3b48f",
      ink: "#191919", ink2: "#5c5c5c", grid: "#ece9e2", axis: "#bdb8ad", surface: "#ffffff", tipBorder: "#d6d1c6",
      connector: "#d9dde2", neutral: "#8f96a0", neutralFill: "#eef0f2", accentFill: "#dbe7f7", accent2Fill: "#fbe3d5",
      zero: "#8a857a", hist: "#8fb3e3", bar: "#5b8fd6", cmpA: "#1d5fbf", cmpB: "#e2611f",
    },
    dark: {
      accent: "#6ea8f7", accent2: "#f28a52", quiet: "#4b525c", quietUp: "#3d679e", quietDown: "#8f4d2b",
      ink: "#ececec", ink2: "#a7adb5", grid: "#2b3037", axis: "#4a5059", surface: "#1b1e23", tipBorder: "#3a4049",
      connector: "#3a4049", neutral: "#8b939e", neutralFill: "#2a2f36", accentFill: "#1f3350", accent2Fill: "#43291b",
      zero: "#8b939e", hist: "#4f7fbf", bar: "#5b8fd6", cmpA: "#6ea8f7", cmpB: "#f28a52",
    },
  };
  const colors = Object.assign({}, PALETTES[document.documentElement.dataset.theme === "dark" ? "dark" : "light"]);
  const setPalette = (name) => Object.assign(colors, PALETTES[name]);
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
    if (option.title) option.title.textStyle = Object.assign({}, option.title.textStyle, { fontSize: 15, width: el.clientWidth - 20, overflow: "break" });
    if (option.title && option.title.subtext) option.title.subtextStyle = Object.assign({}, option.title.subtextStyle, { width: el.clientWidth - 20, overflow: "break" });
    const x = option.xAxis;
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

  const axisName = (name) => ({
    name, nameLocation: "middle",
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

  const tooltip = (formatter, extra) => Object.assign({
    trigger: "item", confine: true, formatter,
    backgroundColor: colors.surface, borderColor: colors.tipBorder,
    textStyle: { fontFamily: fonts.body, fontSize: 13, color: colors.ink },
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
