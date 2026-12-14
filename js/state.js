// Page state kept in the URL query string, so a copied link restores the same view.
// Each setting is registered with a default; only values that differ from the default are written to the URL.
window.CT = window.CT || {};
(function (CT) {
  const defaults = {};
  const values = {};
  const initial = new URLSearchParams(location.search);

  // Register a setting. validate(raw) returns the cleaned value, or undefined to fall back to the default.
  function define(key, def, validate) {
    defaults[key] = def;
    const raw = initial.get(key);
    let v = def;
    if (raw !== null) {
      const cleaned = validate ? validate(raw) : raw;
      if (cleaned !== undefined) v = cleaned;
    }
    values[key] = v;
    return v;
  }

  const get = (key) => values[key];

  function set(key, v) {
    values[key] = v;
    writeUrl();
  }

  function writeUrl() {
    const p = new URLSearchParams();
    for (const k of Object.keys(values)) {
      const v = values[k];
      if (v !== defaults[k]) p.set(k, v == null ? "" : String(v));   // a cleared box is written as key=
    }
    const qs = p.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }

  // Validators for URL values
  const oneOf = (list) => (raw) => (list.map(String).includes(raw) ? raw : undefined);
  const number = (raw) => (raw.trim() === "" ? "" : isNaN(Number(raw)) ? undefined : raw.trim());

  CT.state = { define, get, set, defaults, writeUrl, oneOf, number };
})(window.CT);
