// Sticky navigation: highlights the section being read, collapses into a menu on narrow screens,
// and keeps the sticky bar's height in a CSS variable so linked headings are never hidden under it.
window.CT = window.CT || {};
(function (CT) {
  const nav = document.getElementById("site-nav");
  const menuBtn = document.getElementById("nav-menu");
  const here = document.getElementById("nav-here");
  const getLinks = () => [...nav.querySelectorAll("a[data-spy]")];   // the Q links are added after the data loads

  // Page order of the things the bar points at. Filters and results belong to "Explore".
  const TARGETS = [["overview", "overview"], ["explore", "explore"], ["map", "map"], ["explore-filters", "explore"], ["compare", "compare"],
    ...Array.from({ length: 10 }, (_, i) => ["q" + (i + 1), "q" + (i + 1)]), ["insights", "insights"], ["methods", "methods"]];

  function setHeight() { document.documentElement.style.setProperty("--header-h", nav.offsetHeight + "px"); }

  let current = null;
  function mark(id) {
    if (id === current) return;
    current = id;
    const links = getLinks();
    for (const a of links) {
      const on = a.dataset.spy === id;
      a.classList.toggle("is-current", on);
      if (on) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
    }
    const a = links.find((x) => x.dataset.spy === id);
    here.textContent = a ? (a.textContent.length <= 3 ? a.title : a.textContent) : "";
    const qa = nav.querySelector(".nav-group");
    qa.classList.toggle("has-current", !!a && /^q\d+$/.test(id));
  }

  function spy() {
    const line = nav.offsetHeight + 24;     // a section counts as "current" once its top passes this line
    let id = null;
    for (const [el, link] of TARGETS.map(([t, l]) => [document.getElementById(t), l])) {
      if (!el || el.offsetParent === null) continue;
      if (el.getBoundingClientRect().top <= line) id = link; else break;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) id = "methods";
    mark(id);
  }

  let queued = false;
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; spy(); }); } };

  // ----- phone menu -----
  function setOpen(open) {
    nav.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.querySelector(".nav-menu-text").textContent = open ? "Close" : "Menu";
  }
  menuBtn.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("open")) { setOpen(false); menuBtn.focus(); } });
  document.addEventListener("click", (e) => { if (nav.classList.contains("open") && !nav.contains(e.target)) setOpen(false); });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => { setHeight(); onScroll(); });
  setHeight();
  // sections appear after the data loads, so look again then
  if (CT.ready) CT.ready.then(() => { setHeight(); spy(); });
  spy();
  CT.nav = { spy };
})(window.CT);
