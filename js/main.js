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
        <li><b>Q2 and Q3 use all rows</b> on purpose, to show how much the impossible prices move a mean (Q9, in a later version, will too).</li>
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
    return `<details class="table-view"><summary>Show the numbers as a table</summary><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></details>`;
  }

  function buildQuestion(q, d) {
    const sec = document.createElement("section");
    sec.id = q.id;
    sec.innerHTML = `<h2><span class="qnum">${q.label}</span>${F.esc(q.title)}</h2>
      <p class="question">${F.esc(q.question)}</p>
      <div class="answer"></div>
      <figure class="chart"><div class="chart-box" role="img" aria-label="${F.esc(q.title)}"></div><figcaption></figcaption></figure>
      <div class="table-slot"></div>`;
    $("questions").appendChild(sec);
    const li = document.createElement("li");
    li.innerHTML = `<a href="#${q.id}">${q.label}</a>`;
    $("toc").appendChild(li);

    const result = q.compute(d);
    CT.results[q.id] = result;
    sec.querySelector(".answer").innerHTML = q.answer(result);
    sec.querySelector("figcaption").innerHTML = q.caption(result);
    sec.querySelector(".table-slot").innerHTML = table(q.table(result));
    q.chart(result, sec.querySelector(".chart-box"));
  }

  CT.results = {};
  CT.ready = CT.loadData().then((d) => {
    overview(d);
    methods(d);
    $("overview").classList.remove("hidden");
    $("methods").classList.remove("hidden");
    CT.questions.forEach((q) => buildQuestion(q, d));
    $("loading").remove();
    return d;
  }).catch((err) => {
    const el = $("loading");
    el.classList.add("error");
    el.textContent = "Sorry, the data could not be loaded (" + (err && err.message ? err.message : err) + "). Please reload the page.";
    console.error(err);
  });
})(window.CT);
