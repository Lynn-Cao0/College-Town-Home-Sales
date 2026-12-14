# Project instructions

Project: a data website built from the College-town home sales dataset.

Rules:
- Plain HTML, CSS and JavaScript is the default, and libraries loaded with a script tag are fine. A framework that needs a build step, such as React, Vue, Svelte, Astro or Next.js, is allowed if I ask for one. If we switch to one, update .github/workflows/pages.yml so it builds the site and publishes the build output, and update these rules to match. Don't add server-side code unless I ask for it.
- GitHub Pages publishes the site from the repository root. Use relative paths (data/file.csv, not /data/file.csv) and match the exact upper and lower case of file names.
- The data is in data/college_town_home_sales.csv. Read docs/data_description_sheet.md before writing any analysis code, and follow its warnings. Read zipcode, county_fips and parcel_number as text.
- The same data is also in data/ as Excel, SQLite, DuckDB and Parquet files. Never edit any of the five dataset files (data/college_town_home_sales.*). Save any file made from them under a new name, and put the script that makes it in scripts/.
- Never invent or estimate numbers. Compute every number on the site from the data.
- Work in small steps. Before a large change, describe your plan and wait for my approval.
- After each change, tell me what you changed and how I can check it in my browser, on the live site or in the pull request. I don't install tools, run code or start a local server on my own computer, so don't ask me to.
- Never put passwords, API keys or other secrets in any file.
- .github/workflows/pages.yml publishes the repository's files to GitHub Pages, as they are, each time main is pushed. Only add a build step to it if we move to a framework that needs one.

## Graded rules

Apply these to every number on the site unless a question says otherwise. They are coded once in js/data.js (`CT.rules`) and repeated in scripts/verify_answers.py.

- Valid price = sale_price from 10,000 to 5,000,000 inclusive.
- Campus area = the `university` column (11 values). City = city + state together, e.g. "Champaign, IL" (18 values).
- Days on market = contract_date minus list_date in days, only for rows that have both dates. A blank date is not zero.
- Year and month come from sale_date.
- Use the median unless the question asks for the mean.
- Never remove rows because two sales share an address; listing_id is the key.
- If two or more cities or campus areas tie, report all of them.
- Read zipcode, county_fips and parcel_number as text.
- Q2, Q3 and Q9 use all rows (no price rule).
- Q6 tax burden = sum(tax_annual_amount) / sum(sale_price), using rows with a valid price AND tax_annual_amount > 0 AND tax_annual_amount < 10% of sale_price.
- Blank values are unknown: never treat them as zero or "no".
- Formatting: money as $410,000, percents as 7.6%. Each question section has a written answer with the exact numbers and a chart with a title, axis labels, formatted numbers and the key values labeled or in the tooltip. The answer city/area is in the accent color; others are a quieter color.
- Q1–Q6 never change when a filter changes. The global filter bar affects only the key numbers and the Explore section (chart + sortable table), never Q1–Q10.
- Global filters: campus area, city, year (2023–2026), bedrooms (1, 2, 3, 4, 5+), price min/max, living area range (slider + boxes), garage/basement/fireplace (Any / Yes / No / Unknown; blank = Unknown, never No). The $10,000–$5,000,000 scope always applies on top of the price boxes. Living area at full extent includes rows with a blank living area; once narrowed they are excluded.
- Key numbers: sales, median price, median days on market (both dates), median price per sq ft (living_area_sqft > 0 only). If nothing matches, show a friendly message, not empty charts.
- Q7–Q10 each have their own inputs and depend only on them. Ranges are inclusive; report all ties; highlight the answer city in the accent color. Q7, Q8 and Q10 always apply the $10,000–$5,000,000 scope even if a higher amount is typed. Q9 uses all rows with a sale_date (no price rule), months with no sales show 0. Q10 excludes rows with blank beds.
- Every filter setting, the table sort, and every Q7+ input is stored in the URL query string; a copied link must restore the same view.
- Map filter: one marker per campus area at its landmark (coordinates computed from the data by scripts/campus_landmarks.py into data/campus_landmarks.json). Clicking a marker sets the global campus-area filter (same URL setting as the dropdown); clicking it again or Reset filters clears it.
- Comparison: two campus areas or two cities, valid prices only, ignores the filter bar; its mode and picks are in the URL. Each measure gets its own small chart (never a dual axis).
- Light/dark mode: saved in localStorage, default is the system setting. Charts take colors from `CT.charts.colors` and redraw through `CT.onRerender`; never hard-code chart colors.
- The page must not scroll sideways at 375px; wide tables scroll inside `.table-wrap`.
- After changing any answer, run `python3 scripts/verify_answers.py` and make sure the site shows the same numbers.

## Code layout

- index.html: page skeleton. css/style.css: styles (fonts: Fraunces headings, Source Sans 3 body, IBM Plex Mono captions).
- Spacing: every gap, padding and margin uses the `--sp-1` to `--sp-8` variables in css/style.css (4, 8, 12, 16, 24, 32, 48, 64 px); colors come from the palette variables only.
- js/data.js loads the CSV once with PapaParse and keeps rows in memory as `CT.data` (`rows` = all rows, `valid` = valid-price rows).
- js/stats.js (median, mean, quantiles, ranks, ties), js/format.js (number formats), js/charts.js (ECharts styling).
- js/questions.js holds Q1–Q6 (fixed answers), one object per question (compute / answer / chart / caption / table). js/main.js builds a section for each.
- js/questions-interactive.js holds Q7–Q10: the same shape plus `controls`; compute(data, inputs) gets only its own inputs.
- js/map.js (Leaflet campus map), js/compare.js (side-by-side comparison), js/insights.js (P1 numbers computed from data; P2 text), js/theme.js (light/dark toggle), js/nav.js (sticky navigation, current-section highlight, phone menu).
- js/state.js keeps settings in the URL (`CT.state.define/get/set`). js/filters.js builds the global filter bar, key numbers and Explore section (`CT.data.valid` is the base; never touches Q1–Q10).
