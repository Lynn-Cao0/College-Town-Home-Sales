// Leaflet map of the campus landmarks (one per campus area). Clicking a marker sets the global campus-area filter
// (the same setting as the Campus area dropdown, so it is in the shareable URL); clicking it again clears it.
// Landmark coordinates come from data/campus_landmarks.json, made by scripts/campus_landmarks.py.
window.CT = window.CT || {};
(function (CT) {
  const S = CT.stats, F = CT.fmt, C = CT.charts, ST = CT.state;
  // Background tiles. Esri's keyless Canvas basemaps first (gray base + a separate label layer on top);
  // if they fail, OpenStreetMap's standard tiles (darkened with a CSS filter on the tile pane in dark mode).
  const ESRI = "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/";
  const PROVIDERS = {
    esri: {
      base: { light: ESRI + "World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}", dark: ESRI + "World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}" },
      labels: { light: ESRI + "World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}", dark: ESRI + "World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}" },
      attribution: "Tiles &copy; Esri", maxZoom: 16,
    },
    osm: {
      base: { light: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", dark: "https://tile.openstreetmap.org/{z}/{x}/{y}.png" },
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors', maxZoom: 19,
    },
  };

  let map = null, layers = [], provider = "esri", bounds = null, userMoved = false, noteCtl = null;
  const markers = new Map();   // campus -> { marker, info }

  const theme = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

  function radius(n, maxN) { return 7 + 13 * Math.sqrt(n / maxN); }

  function style(campus) {
    const sel = ST.get("campus") === campus;
    const anySel = ST.get("campus") !== "all";
    return {
      radius: markers.get(campus).r + (sel ? 4 : 0),
      color: sel ? C.colors.ink : C.colors.surface, weight: sel ? 3 : 1.5,
      fillColor: sel ? C.colors.accent : anySel ? C.colors.neutral : C.colors.bar,
      fillOpacity: sel ? 0.95 : anySel ? 0.55 : 0.85,
    };
  }

  function restyle() {
    for (const [campus, m] of markers) {
      m.marker.setStyle(style(campus));
      const path = m.marker._path;   // the SVG circle Leaflet drew for this marker
      if (path) path.setAttribute("aria-pressed", String(ST.get("campus") === campus));
      if (ST.get("campus") === campus) m.marker.bringToFront();
    }
    const sel = ST.get("campus");
    const el = document.getElementById("map-status");
    if (el) el.innerHTML = sel === "all" ? "No campus selected: showing all campus areas. Click a marker, or focus it and press Enter, to filter."
      : `Filtering to <strong>${F.esc(sel)}</strong>. Click the marker again, or Reset filters, to clear.`;
  }

  function note(text) {
    const el = noteCtl && noteCtl.getContainer();
    if (!el) return;
    el.textContent = text || "";
    el.style.display = text ? "" : "none";
  }

  function setTiles() {
    if (!map) return;
    layers.forEach((l) => map.removeLayer(l));
    layers = [];
    const P = PROVIDERS[provider], t = theme();
    const box = map.getContainer();
    box.classList.toggle("osm-dark", provider === "osm" && t === "dark");   // filter applies to the tile pane only
    let loads = 0, errors = 0;
    const base = L.tileLayer(P.base[t], { attribution: P.attribution, maxZoom: P.maxZoom });
    base.on("tileload", () => { loads++; if (errors === 0) note(""); });
    base.on("tileerror", () => {
      errors++;
      if (loads === 0 && errors >= 3 && provider === "esri") { provider = "osm"; setTiles(); return; }
      note(loads === 0 ? "The background map could not load. The markers still work: hover for details, click to filter."
        : "Some background map tiles did not load. The markers still work.");
    });
    layers.push(base.addTo(map));
    if (P.labels) {
      const lab = L.tileLayer(P.labels[t], { pane: "labels", maxZoom: P.maxZoom });
      layers.push(lab.addTo(map));
    }
    note("");
    restyle();
  }

  function fit() {
    if (map && bounds) map.fitBounds(bounds, { padding: [28, 28] });
  }

  async function build() {
    const box = document.getElementById("campus-map");
    if (typeof L === "undefined") { box.innerHTML = '<p class="note">The map library did not load. The Campus area dropdown still works.</p>'; return; }
    let landmarks;
    try {
      landmarks = (await (await fetch("data/campus_landmarks.json")).json()).campuses;
    } catch (e) {
      box.innerHTML = '<p class="note">The campus locations could not be loaded. The Campus area dropdown still works.</p>';
      return;
    }
    const g = S.groupBy(CT.data.valid, "campus");
    const maxN = Math.max(...[...g.values()].map((rs) => rs.length));

    map = L.map(box, { scrollWheelZoom: false, worldCopyJump: false, zoomSnap: 0.25 });
    map.createPane("labels");                       // place names above the gray base, below the markers
    map.getPane("labels").style.zIndex = 350;
    map.getPane("labels").style.pointerEvents = "none";
    noteCtl = L.control({ position: "bottomleft" });
    noteCtl.onAdd = () => { const d = L.DomUtil.create("div", "map-note"); d.setAttribute("role", "status"); d.style.display = "none"; return d; };
    noteCtl.addTo(map);
    map.on("dragstart", () => { userMoved = true; });
    for (const lm of landmarks) {
      const rs = g.get(lm.university) || [];
      const info = { n: rs.length, median: S.median(rs.map((r) => r.sale_price)) };
      const m = { r: radius(info.n, maxN), info };
      markers.set(lm.university, m);
      m.marker = L.circleMarker([lm.lat, lm.lon], { radius: m.r, bubblingMouseEvents: false })
        .bindTooltip(`<b>${F.esc(lm.university)}</b><br>${F.int(info.n)} sales<br>Median sale price ${F.money(info.median)}`,
          { direction: "top", offset: [0, -6], className: "ct-tip" })
        .on("click", () => CT.filters.setCampus(ST.get("campus") === lm.university ? "all" : lm.university))
        .addTo(map);
    }
    bounds = L.latLngBounds(landmarks.map((l) => [l.lat, l.lon]));
    fit();                                          // initial view shows every campus marker
    // Keyboard access: each marker is a tab stop that works like a button and shows its tooltip while focused.
    // (Leaflet draws the SVG circles only once the map has a view, so this runs after fit().)
    for (const [campus, m] of markers) {
      const path = m.marker._path;
      if (!path) continue;
      path.setAttribute("tabindex", "0");
      path.setAttribute("role", "button");
      path.setAttribute("aria-label", `${campus}: ${F.int(m.info.n)} sales, median sale price ${F.money(m.info.median)}. Press Enter to filter to this campus area.`);
      path.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); m.marker.fire("click"); } });
      path.addEventListener("focus", () => m.marker.openTooltip());
      path.addEventListener("blur", () => m.marker.closeTooltip());
    }
    restyle();
    setTiles();
    CT.filters.onChange(restyle);
    CT.onRerender(setTiles);
    window.addEventListener("resize", () => { map.invalidateSize(); if (!userMoved) fit(); });
    CT.results.map = { campuses: [...markers].map(([k, m]) => ({ campus: k, n: m.info.n, median: m.info.median })) };
  }

  CT.campusMap = { build };
})(window.CT);
