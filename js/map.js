// Leaflet map of the 11 campus landmarks. Clicking a marker sets the global campus-area filter
// (the same setting as the Campus area dropdown, so it is in the shareable URL); clicking it again clears it.
// Landmark coordinates come from data/campus_landmarks.json, made by scripts/campus_landmarks.py.
window.CT = window.CT || {};
(function (CT) {
  const S = CT.stats, F = CT.fmt, C = CT.charts, ST = CT.state;
  const TILES = {
    light: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
    dark: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
  };
  const ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>';

  let map = null, tiles = null;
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
      if (ST.get("campus") === campus) m.marker.bringToFront();
    }
    const sel = ST.get("campus");
    const el = document.getElementById("map-status");
    if (el) el.innerHTML = sel === "all" ? "No campus selected: showing all campus areas. Click a marker to filter."
      : `Filtering to <strong>${F.esc(sel)}</strong>. Click the marker again, or Reset filters, to clear.`;
  }

  function setTiles() {
    if (!map) return;
    if (tiles) map.removeLayer(tiles);
    tiles = L.tileLayer(TILES[theme()], { attribution: ATTR, subdomains: "abcd", maxZoom: 18 }).addTo(map);
    restyle();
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
    map.fitBounds(L.latLngBounds(landmarks.map((l) => [l.lat, l.lon])).pad(0.12));
    setTiles();
    CT.filters.onChange(restyle);
    CT.onRerender(setTiles);
    window.addEventListener("resize", () => map.invalidateSize());
    CT.results.map = { campuses: [...markers].map(([k, m]) => ({ campus: k, n: m.info.n, median: m.info.median })) };
  }

  CT.campusMap = { build };
})(window.CT);
