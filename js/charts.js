// Shared chart styling and helpers for Apache ECharts.
window.CT = window.CT || {};
(function (CT) {
  const css = getComputedStyle(document.documentElement);
  const v = (name) => css.getPropertyValue(name).trim();
  const colors = {
    accent: v("--accent") || "#1d5fbf",
    accent2: v("--accent-2") || "#e2611f",
    quiet: v("--quiet") || "#c4c9d0",
    quietUp: "#9dc0ea",     // Q4 increases (not the answer)
    quietDown: "#f3b48f",   // Q4 decreases
    ink: "#191919",
    ink2: "#5c5c5c",
    grid: "#ece9e2",
  };
  const fonts = {
    head: "Fraunces, Georgia, serif",
    body: "'Source Sans 3', 'Segoe UI', sans-serif",
    cap: "'IBM Plex Mono', ui-monospace, monospace",
  };

  const charts = [];
  window.addEventListener("resize", () => charts.forEach((c) => c.resize()));

  // On narrow screens, wrap long category names (campus areas) instead of letting them run into the bars.
  function fitNarrow(el, option) {
    if (el.clientWidth >= 600) return;
    const y = option.yAxis;
    if (y && y.type === "category") {
      y.axisLabel = Object.assign({}, y.axisLabel, { width: Math.round(el.clientWidth * 0.32), overflow: "break", fontSize: 11, lineHeight: 13 });
    }
    if (option.title) option.title.textStyle = Object.assign({}, option.title.textStyle, { fontSize: 15, width: el.clientWidth - 20, overflow: "break" });
    if (option.title && option.title.subtext) option.title.subtextStyle = Object.assign({}, option.title.subtextStyle, { width: el.clientWidth - 20, overflow: "break" });
    const x = option.xAxis;
    if (x && x.type === "value") x.splitNumber = 3;
    if (option.grid) option.grid.top = (option.grid.top || 60) + 30;
  }

  function make(el, option) {
    fitNarrow(el, option);
    let chart = echarts.getInstanceByDom(el);
    if (chart) chart.resize();
    else { chart = echarts.init(el, null, { renderer: "canvas" }); charts.push(chart); }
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

  const valueAxisStyle = {
    axisLine: { show: false }, axisTick: { show: false },
    splitLine: { lineStyle: { color: colors.grid } },
    axisLabel: { color: colors.ink2, fontFamily: fonts.cap, fontSize: 11 },
  };
  const catAxisStyle = {
    axisLine: { lineStyle: { color: "#bdb8ad" } }, axisTick: { show: false },
    axisLabel: { color: colors.ink, fontFamily: fonts.body, fontSize: 13, interval: 0 },
  };

  const tooltip = (formatter, extra) => Object.assign({
    trigger: "item", confine: true, formatter,
    backgroundColor: "#fff", borderColor: "#d6d1c6",
    textStyle: { fontFamily: fonts.body, fontSize: 13, color: colors.ink },
  }, extra || {});

  const rounded = (horizontal) => (horizontal ? [0, 4, 4, 0] : [4, 4, 0, 0]);

  CT.charts = { make, title, axisName, valueAxisStyle, catAxisStyle, tooltip, colors, fonts, rounded };
})(window.CT);
