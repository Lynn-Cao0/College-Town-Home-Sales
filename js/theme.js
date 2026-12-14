// Light/dark toggle. The first choice comes from the inline script in <head> (saved choice, else system setting).
// Clicking saves the choice in localStorage, swaps the CSS variables and redraws every chart and the map tiles.
window.CT = window.CT || {};
(function (CT) {
  const root = document.documentElement;
  const btn = document.getElementById("theme-toggle");
  const current = () => (root.dataset.theme === "dark" ? "dark" : "light");

  function label() {
    const dark = current() === "dark";
    btn.setAttribute("aria-pressed", String(dark));
    btn.querySelector(".theme-label").textContent = dark ? "Light mode" : "Dark mode";
    btn.title = dark ? "Switch to light mode" : "Switch to dark mode";
  }

  function apply(name, save) {
    root.dataset.theme = name;
    if (save) { try { localStorage.setItem("ct-theme", name); } catch (e) {} }
    CT.charts.setPalette(name);
    label();
    if (CT.rerender) CT.rerender();
  }

  btn.addEventListener("click", () => apply(current() === "dark" ? "light" : "dark", true));
  // Follow the system setting only while the visitor has not chosen one.
  if (window.matchMedia) {
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
      let saved = null;
      try { saved = localStorage.getItem("ct-theme"); } catch (err) {}
      if (!saved) apply(e.matches ? "dark" : "light", false);
    });
  }
  label();
  CT.theme = { apply, current };
})(window.CT);
