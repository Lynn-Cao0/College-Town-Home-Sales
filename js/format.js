// Number and text formatting shared by every section.
window.CT = window.CT || {};
(function (CT) {
  const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  const int0 = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

  CT.fmt = {
    money: (v) => (v == null || isNaN(v) ? "n/a" : usd0.format(Math.round(v))),
    // Short money for axes: $410K, $1.2M
    moneyShort: (v) => {
      if (Math.abs(v) >= 1e6) return "$" + (v / 1e6).toFixed(v % 1e6 === 0 ? 0 : 1) + "M";
      if (Math.abs(v) >= 1e3) return "$" + Math.round(v / 1e3) + "K";
      return "$" + v;
    },
    int: (v) => int0.format(v),
    // ratio -> "7.6%"
    pct: (r, d = 1) => (r * 100).toFixed(d) + "%",
    // ratio -> "+7.6%" / "-4.6%"
    pctSigned: (r, d = 1) => (r > 0 ? "+" : r < 0 ? "−" : "") + Math.abs(r * 100).toFixed(d) + "%",
    // 7 -> "7", 34.25 -> "34.3"
    num1: (v) => (Number.isInteger(v) ? String(v) : v.toFixed(1)),
    // 1 -> "1 sale", 2 -> "2 sales"
    sales: (n) => (n === 1 ? "1 sale" : n.toLocaleString("en-US") + " sales"),
    days: (v) => (Number.isInteger(v) ? v : v.toFixed(1)) + (v === 1 ? " day" : " days"),
    // ["A"] -> "A"; ["A","B"] -> "A and B"; ["A","B","C"] -> "A, B and C"
    list: (names) => names.length <= 1 ? (names[0] || "") :
      names.slice(0, -1).join(", ") + " and " + names[names.length - 1],
    // Friendly message for any chart, table or number that has no sales to show. `detail` says what was asked,
    // `hint` says how to get results. (Pass detail as already-escaped HTML.)
    emptyState: (detail, hint) => `<div class="empty-state" role="status">
      <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/><path d="M8 10.5h5"/></svg>
      <div><strong>No sales match these settings.</strong>${detail ? `<p>${detail}</p>` : ""}<p class="hint">${hint}</p></div></div>`,
    esc: (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])),
  };
})(window.CT);
