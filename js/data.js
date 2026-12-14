// Loads data/college_town_home_sales.csv once and keeps the parsed rows in memory (CT.data).
// Every rule from AGENTS.md "Graded rules" lives here, so all sections apply it the same way.
window.CT = window.CT || {};
(function (CT) {
  const CSV_PATH = "data/college_town_home_sales.csv";

  // Columns read as numbers. Everything else stays text, including zipcode, county_fips and
  // parcel_number (leading zeros matter) and listing_id (the key).
  const NUMERIC = ["latitude", "longitude", "miles_to_campus", "sale_price", "beds", "baths",
    "living_area_sqft", "lot_size_sqft", "year_built", "stories", "has_basement", "has_garage",
    "garage_spaces", "has_cooling", "has_heating", "has_fireplace", "tax_annual_amount", "tax_assessed_value"];

  const rules = {
    PRICE_MIN: 10000,
    PRICE_MAX: 5000000,
    TAX_MAX_SHARE: 0.10,
    isValidPrice: (r) => r.sale_price != null && r.sale_price >= 10000 && r.sale_price <= 5000000,
    // Q6 tax filter: valid price, tax > 0 and tax < 10% of sale price
    isUsableTax: (r) => rules.isValidPrice(r) && r.tax_annual_amount != null &&
      r.tax_annual_amount > 0 && r.tax_annual_amount < 0.10 * r.sale_price,
  };

  // "YYYY-MM-DD" -> whole days since 1970-01-01 (UTC, so daylight saving never shifts it)
  function dayNumber(s) {
    if (!s) return null;
    const [y, m, d] = s.split("-").map(Number);
    return Date.UTC(y, m - 1, d) / 86400000;
  }

  function prepare(raw) {
    const r = {};
    for (const k in raw) {
      const v = raw[k] == null ? "" : String(raw[k]).trim();
      r[k] = v === "" ? null : v;            // blank = unknown, never zero
    }
    for (const k of NUMERIC) r[k] = r[k] == null ? null : Number(r[k]);
    r.cityState = r.city + ", " + r.state;    // "Champaign, IL"
    r.campus = r.university;
    r.saleYear = r.sale_date ? Number(r.sale_date.slice(0, 4)) : null;
    r.saleMonth = r.sale_date ? Number(r.sale_date.slice(5, 7)) : null;
    // Days on market = contract_date - list_date, only when both dates exist.
    r.daysOnMarket = r.list_date && r.contract_date ? dayNumber(r.contract_date) - dayNumber(r.list_date) : null;
    r.validPrice = rules.isValidPrice(r);
    return r;
  }

  function load() {
    return new Promise((resolve, reject) => {
      Papa.parse(CSV_PATH, {
        download: true, header: true, skipEmptyLines: true, dynamicTyping: false,
        complete: (res) => {
          const rows = res.data.map(prepare);
          CT.data = {
            rows,                                   // every row (35,442)
            valid: rows.filter((r) => r.validPrice), // valid-price rows
            cities: [...new Set(rows.map((r) => r.cityState))].sort(),
            campuses: [...new Set(rows.map((r) => r.campus))].sort(),
            parseErrors: res.errors.length,
          };
          resolve(CT.data);
        },
        error: (err) => reject(err),
      });
    });
  }

  CT.rules = rules;
  CT.loadData = load;
})(window.CT);
