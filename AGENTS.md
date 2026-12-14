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
- After changing any answer, run `python3 scripts/verify_answers.py` and make sure the site shows the same numbers.

## Code layout

- index.html: page skeleton. css/style.css: styles (fonts: Fraunces headings, Source Sans 3 body, IBM Plex Mono captions).
- js/data.js loads the CSV once with PapaParse and keeps rows in memory as `CT.data` (`rows` = all rows, `valid` = valid-price rows).
- js/stats.js (median, mean, quantiles, ranks, ties), js/format.js (number formats), js/charts.js (ECharts styling).
- js/questions.js holds one object per question (compute / answer / chart / caption / table). js/main.js builds a section for each. To add Q7+, append an object to that list.
