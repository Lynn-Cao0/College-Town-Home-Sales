// Page start-up: load the data once, then fill the overview, the methods section and one
// section per entry in CT.questions. Results are kept in CT.results for later features.
window.CT = window.CT || {};
(function (CT) {
  const F = CT.fmt, S = CT.stats;
  const $ = (id) => document.getElementById(id);

  function overview(d) {
    const n = d.rows.length, v = d.valid.length;
    const med = S.median(d.valid.map((r) => r.sale_price));
    const dom = d.valid.filter((r) => r.daysOnMarket != null);
    const years = d.rows.filter((r) => r.sale_date).map((r) => r.sale_date).sort();
    $("overview-text").innerHTML = `This report covers <strong>${F.int(n)}</strong> completed home sales in
      <strong>${d.cities.length}</strong> cities and towns around <strong>${d.campuses.length}</strong> university campuses,
      closing between ${years[0]} and ${years[years.length - 1]}. Each section below answers one question, with the answer in words,
      a chart, and a table of the exact numbers.`;
    // Short intro under the page title: what the dataset covers.
    const month = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
    const fact = (v, l) => `<li><strong>${v}</strong> ${l}</li>`;
    $("hero-facts").innerHTML = fact(F.int(n), "home sales") + fact(d.cities.length, "cities and towns") + fact(d.campuses.length, "campus areas") +
      fact(`${month(years[0])} to ${month(years[years.length - 1])}`, "sale dates");
    const stat = (val, label) => `<div class="stat"><div class="v">${val}</div><div class="l">${label}</div></div>`;
    $("overview-stats").innerHTML =
      stat(F.int(n), "home sales (all rows)") +
      stat(F.int(v), "with a valid price") +
      stat(F.money(med), "median sale price (valid prices)") +
      stat(F.days(S.median(dom.map((r) => r.daysOnMarket))), "median days on market");
  }

  function methods(d) {
    const n = d.rows.length, v = d.valid.length;
    const under = d.rows.filter((r) => r.sale_price < CT.rules.PRICE_MIN).length;
    const over = d.rows.filter((r) => r.sale_price > CT.rules.PRICE_MAX).length;
    const both = d.rows.filter((r) => r.daysOnMarket != null).length;
    const bothValid = d.valid.filter((r) => r.daysOnMarket != null).length;
    const noList = d.rows.filter((r) => !r.list_date).length, noContract = d.rows.filter((r) => !r.contract_date).length;
    const noSale = d.rows.filter((r) => !r.sale_date).length;
    const tax = d.rows.filter(CT.rules.isUsableTax).length;
    const taxBlank = d.valid.filter((r) => r.tax_annual_amount == null).length;
    const taxZero = d.valid.filter((r) => r.tax_annual_amount != null && r.tax_annual_amount <= 0).length;
    const taxHigh = d.valid.filter((r) => r.tax_annual_amount > 0 && r.tax_annual_amount >= 0.10 * r.sale_price).length;
    const la = d.valid.map((r) => r.living_area_sqft).filter((x) => x != null);
    const laMin = Math.min(...la), laMax = Math.max(...la), laZero = la.filter((x) => x === 0).length;
    const laBlank = d.valid.length - la.length;
    const bsmtBlank = d.valid.filter((r) => r.has_basement == null).length, fpBlank = d.valid.filter((r) => r.has_fireplace == null).length;
    const maxP = Math.max(...d.rows.map((r) => r.sale_price)), minP = Math.min(...d.rows.map((r) => r.sale_price));
    $("methods-body").innerHTML = `
      <p>All numbers are computed in your browser from <code>data/college_town_home_sales.csv</code>
      (${F.int(n)} rows, one per completed sale). The file is loaded with PapaParse; charts use Apache ECharts.
      Nothing is typed in by hand.</p>
      <h3>Rules used everywhere</h3>
      <ul>
        <li><b>Valid price.</b> A sale price from ${F.money(CT.rules.PRICE_MIN)} to ${F.money(CT.rules.PRICE_MAX)}, inclusive.
          ${F.int(v)} of ${F.int(n)} sales qualify; ${F.int(under)} are below ${F.money(CT.rules.PRICE_MIN)} (as low as ${F.money(minP)})
          and ${F.int(over)} are above ${F.money(CT.rules.PRICE_MAX)} (up to ${F.money(maxP)}).
          Unless a question says otherwise, only valid prices are used.</li>
        <li><b>Q2, Q3 and Q9 use all rows</b> on purpose: Q2 and Q3 to show how much the impossible prices move a mean, and Q9 because it counts sales rather than averaging prices.</li>
        <li><b>Places.</b> A city is the city and state together (for example "Champaign, IL"): ${d.cities.length} cities.
          A campus area is the <code>university</code> column, the nearest campus by coordinates: ${d.campuses.length} areas.</li>
        <li><b>Median, not mean</b>, unless a question asks for the mean. A median is the middle sale (the average of the two middle sales when the count is even).</li>
        <li><b>Year and month</b> come from <code>sale_date</code>, the closing date.</li>
        <li><b>No deduplication by address.</b> Several different apartments can share one street address, so every row is kept;
          <code>listing_id</code> is the key.</li>
        <li><b>Ties.</b> When two or more cities or campus areas tie for an answer, all of them are named.</li>
      </ul>
      <h3>Days on market</h3>
      <p>Days on market = <code>contract_date</code> minus <code>list_date</code>, in days: the time from listing to an accepted offer,
      not to closing. It is computed only when both dates exist: ${F.int(both)} of ${F.int(n)} rows
      (${F.int(bothValid)} with a valid price). ${F.int(noList)} rows have no list date (mostly off-market or builder sales) and
      ${F.int(noContract)} have no contract date. Those rows are left out of days on market; a blank date is never treated as zero.</p>
      <h3>Missing values</h3>
      <p>A blank cell means "not known". It is never read as zero, "no" or "false", and rows are only left out of the calculations
      that need the missing value. For example, ${F.int(noSale)} rows with no sale date are left out of the year comparison in Q4 only.
      ZIP code, county FIPS and parcel number are read as text so leading zeros are kept.</p>
      <h3>Property tax (Q6)</h3>
      <p>Tax burden for a campus area = the sum of <code>tax_annual_amount</code> divided by the sum of <code>sale_price</code>,
      over sales with a valid price, a tax amount above $0, and a tax amount below 10% of the sale price.
      ${F.int(tax)} sales qualify. Of the valid-price sales, ${F.int(taxBlank)} have no tax amount, ${F.int(taxZero)} have $0,
      and ${F.int(taxHigh)} have a tax of 10% of the price or more (an impossible bill, such as one recorded at $1,000,000,000).</p>
      <h3>Explore filters</h3>
      <p>The filter bar changes only the key numbers, the chart and the table in "Explore the sales". Q1 to Q10 never use it.</p>
      <ul>
        <li>The valid-price scope ($10,000 to $5,000,000) always applies. The price boxes narrow it further (both ends inclusive),
          so a maximum typed above $5,000,000 still leaves out the sales above $5,000,000.</li>
        <li><b>Year</b> is the year of <code>sale_date</code>; a sale with no sale date is left out once a year is chosen.
          <b>5+</b> bedrooms means 5 or more.</li>
        <li><b>Living area.</b> ${F.int(laBlank)} valid-price sales have no living area recorded. While the living-area range is at its full extent
          (${F.int(laMin)} to ${F.int(laMax)} sq ft), they are included. Once either end is narrowed, they are left out, because they cannot be shown to be inside the range.</li>
        <li><b>Garage, basement and fireplace</b> each offer Any, Yes, No and Unknown. A blank value is Unknown, never No.
          Among valid-price sales, ${F.int(bsmtBlank)} have no basement value and ${F.int(fpBlank)} have no fireplace value; every sale has a garage value.</li>
        <li><b>Key numbers.</b> Median days on market uses only filtered sales with both dates. Median price per sq ft is
          sale price ÷ <code>living_area_sqft</code>, only for sales with a living area above 0 (${F.int(laZero)} valid-price sales record 0).</li>
        <li>The filter settings (including a campus picked on the map), the table sort, the comparison picks and the inputs of Q7 to Q10 are stored in the page address, so a copied link opens the same view. The light or dark choice is saved in your browser instead.</li>
      </ul>
      <h3>Map filter</h3>
      <p>The map shows one marker per campus area, at that campus's landmark. The description sheet names the landmarks
      (Foellinger Auditorium, the Diag, Bascom Hill and so on) but does not list their coordinates, so they are computed from the data:
      <code>miles_to_campus</code> is each home's straight-line distance to its landmark, and <code>scripts/campus_landmarks.py</code>
      finds, for each campus area, the point whose distance to every home best matches it (least squares). The fitted points reproduce
      every row's <code>miles_to_campus</code> to within 0.05 miles, which is the rounding of that column. They are saved in
      <code>data/campus_landmarks.json</code>. A marker's tooltip shows all valid-price sales in that campus area, whatever the filters.
      Clicking a marker sets the campus area filter, exactly like the dropdown; clicking it again clears it. Background tiles: Esri's keyless light or dark gray Canvas basemaps with a place-name layer (Tiles © Esri). If those cannot load, the map switches to OpenStreetMap tiles (© OpenStreetMap contributors), and a small note appears if tiles still fail.</p>
      <h3>Comparison</h3>
      <p>The side-by-side comparison uses valid-price sales only and ignores the filter bar. Days on market and price per sq ft follow
      the same rules as the key numbers (both dates required; living area above 0). Each measure gets its own small chart, so values with
      different units never share an axis.</p>
      <h3>Q7 to Q10</h3>
      <p>Each of these questions has its own inputs, and its answer depends only on them. All ranges are inclusive and every tie is reported.</p>
      <ul>
        <li><b>Q7</b>: valid prices with exactly the chosen number of bedrooms. A city with no such sale is listed as "no sales".</li>
        <li><b>Q8</b>: valid prices inside the typed price range; the $10,000 to $5,000,000 scope is applied on top of what is typed.
          Days on market as above (both dates required). A blank box means no limit on that side.</li>
        <li><b>Q9</b>: all rows with a sale date, with no price rule, like Q2 and Q3. Months with no sales show 0.</li>
        <li><b>Q10</b>: valid prices in the chosen campus area, at or under the budget (capped at $5,000,000), with at least the chosen number
          of bedrooms. Rows with a blank bedroom count would be left out (the dataset has none). <code>miles_to_campus</code> is straight-line distance.</li>
      </ul>
      <h3>Source</h3>
      <blockquote class="cite">College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation
      Center for Business Emerging Technologies. Data collected March 2026.</blockquote>
      <p>Values are as reported by the collection source and were not checked against county records.
      An independent check of every answer, written in Python with pandas, is in <code>scripts/verify_answers.py</code>.</p>`;
  }

  function table(t) {
    const num = new Set(t.num || []), hl = new Set(t.hl || []), hl2 = new Set(t.hl2 || []);
    const head = t.head.map((h, i) => `<th${num.has(i) ? ' class="num"' : ""}>${F.esc(h)}</th>`).join("");
    const body = t.rows.map((row, ri) => `<tr${hl.has(ri) ? ' class="hl"' : hl2.has(ri) ? ' class="hl2"' : ""}>` +
      row.map((c, i) => `<td${num.has(i) ? ' class="num"' : ""}>${F.esc(c)}</td>`).join("") + "</tr>").join("");
    return `<details class="table-view"><summary>Show the numbers as a table</summary><div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div></details>`;
  }

  // Every question section has the same layout: label (Q1...Q10), the question, [inputs for Q7 to Q10],
  // the answer box (key numbers in bold), the chart, then the table link.
  function questionShell(q, controlsHtml, live) {
    const sec = document.createElement("section");
    sec.id = q.id;
    sec.className = "q-section";
    sec.innerHTML = `<p class="eyebrow q-label">${q.label}</p>
      <h2>${F.esc(q.title)}</h2>
      <p class="question">${F.esc(q.question)}</p>
      ${controlsHtml || ""}
      <div class="answer"${live ? ' aria-live="polite"' : ""}></div>
      <figure class="chart"><div class="chart-box" role="img" aria-label="${F.esc(q.title)}"></div><figcaption></figcaption></figure>
      <div class="table-slot"></div>`;
    $("questions").appendChild(sec);
    const li = document.createElement("li");
    li.innerHTML = `<a href="#${q.id}" data-spy="${q.id}" title="${F.esc(q.label + ": " + q.title)}">${q.label}</a>`;
    $("toc-q").appendChild(li);
    return sec;
  }

  function buildQuestion(q, d) {
    const sec = questionShell(q, "", false);

    const result = q.compute(d);
    CT.results[q.id] = result;
    sec.querySelector(".answer").innerHTML = q.answer(result);
    sec.querySelector("figcaption").innerHTML = q.caption(result);
    sec.querySelector(".table-slot").innerHTML = table(q.table(result));
    q.chart(result, sec.querySelector(".chart-box"));
    CT.onRerender(() => {
      sec.querySelector("figcaption").innerHTML = q.caption(result);
      q.chart(result, sec.querySelector(".chart-box"));
    });
  }

  // Sections with their own inputs (Q7+). Inputs live in the URL; every change recomputes answer, chart and table.
  function buildInteractive(q, d) {
    const inputs = {};
    for (const c of q.controls) {
      const opts = c.options ? c.options(d) : null;
      inputs[c.key] = CT.state.define(c.key, c.def(d), opts ? CT.state.oneOf(opts.map((o) => o[0])) : CT.state.number);
      c._opts = opts;
    }
    const ctl = q.controls.map((c) => c.type === "select"
      ? `<label class="ctl"><span>${c.label}</span><select data-key="${c.key}">${c._opts.map(([v, t]) =>
          `<option value="${F.esc(v)}"${v === inputs[c.key] ? " selected" : ""}>${F.esc(t)}</option>`).join("")}</select></label>`
      : `<label class="ctl"><span>${c.label}</span><input type="number" data-key="${c.key}" ${c.attrs || ""} value="${F.esc(inputs[c.key])}"></label>`).join("");
    const sec = questionShell(q, `<form class="q-controls" onsubmit="return false">${ctl}<small class="note">These inputs only affect ${q.label}.</small></form>`, true);

    const fig = sec.querySelector("figure"), box = sec.querySelector(".chart-box");
    const run = () => {
      const now = {};
      for (const c of q.controls) now[c.key] = CT.state.get(c.key);
      const result = q.compute(d, now);
      result.inputs = now;
      CT.results[q.id] = result;
      const ans = sec.querySelector(".answer");
      ans.innerHTML = q.answer(result);
      ans.classList.toggle("is-empty", !!result.empty);   // friendly "No sales match these settings" message, no empty chart or table
      if (result.empty) {
        fig.classList.add("hidden");
        sec.querySelector(".table-slot").innerHTML = "";
        return;
      }
      fig.classList.remove("hidden");
      sec.querySelector("figcaption").innerHTML = q.caption(result);
      const keepOpen = sec.querySelector("details[open]");
      sec.querySelector(".table-slot").innerHTML = table(q.table(result));
      if (keepOpen) sec.querySelector("details").open = true;
      q.chart(result, box);
    };
    sec.querySelectorAll("[data-key]").forEach((el) => {
      el.addEventListener(el.tagName === "SELECT" ? "change" : "input", () => { CT.state.set(el.dataset.key, el.value.trim()); run(); });
    });
    run();
    CT.onRerender(run);
  }

  CT.results = {};
  // The page needs PapaParse and ECharts from their CDNs; say so plainly if one of them did not arrive.
  function checkLibraries() {
    const missing = [["Papa", "the CSV reader"], ["echarts", "the charting library"]].filter(([g]) => typeof window[g] === "undefined");
    if (missing.length) throw new Error(missing.map((m) => m[1]).join(" and ") + " could not be downloaded");
  }

  CT.ready = Promise.resolve().then(() => { checkLibraries(); return CT.loadData(); }).then((d) => {
    overview(d);
    methods(d);
    $("overview").classList.remove("hidden");
    $("methods").classList.remove("hidden");
    $("explore").classList.remove("hidden");   // show first: charts need the section's real width
    CT.filters.build();
    CT.questions.forEach((q) => buildQuestion(q, d));            // Q1–Q6: fixed, never filtered
    CT.interactiveQuestions.forEach((q) => buildInteractive(q, d)); // Q7+: own inputs only
    $("compare").classList.remove("hidden");
    CT.compare.build();
    $("insights").classList.remove("hidden");
    CT.insights.build(d);
    CT.campusMap.build();   // async: fetches data/campus_landmarks.json
    if (location.hash && document.querySelector(location.hash)) document.querySelector(location.hash).scrollIntoView();
    $("loading").remove();
    return d;
  }).catch((err) => {
    const el = $("loading");
    el.classList.add("error");
    el.innerHTML = `<div class="loading-head"><svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5"/><path d="M12 16.5v.01"/></svg>
      <div><strong>Sorry, the data could not be loaded.</strong>
        <span>Check your internet connection, then try again. What the browser reported: ${F.esc(err && err.message ? err.message : err)}.</span>
        <button type="button" class="btn btn-primary" id="reload">Try again</button></div></div>`;
    $("reload").addEventListener("click", () => location.reload());
    console.error(err);
  });
})(window.CT);
