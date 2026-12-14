# Agent log

Add a dated entry each time you work with your AI coding agent, with the newest entry at the bottom. Each entry records what you asked the agent, what it produced, and what you checked or changed. Paste your key prompts in exactly as you typed them. Include at least one time the agent got something wrong, and how you caught it.

Copy this outline for each entry:

```markdown
## YYYY-MM-DD: What you worked on

- **Asked:** "Paste your prompt here."
- **Agent produced:** What it made or changed.
- **Checked or changed:** How you checked it, and what you fixed.
```
## 2026-11-18 — Claude (claude.ai)
Task: Replace the placeholder index.html with a dashboard built from data/college_town_home_sales.csv:
KPIs, median sale price by city (bar chart), sortable city table, campus filter.
Rules: sales from $10,000 to $5,000,000 only; days on market = contract_date − list_date when both exist;
price per sq ft only when living_area_sqft > 0; no deduplication by address.
Check: city medians (sales ≥ $1,000) matched the table in docs/data_description_sheet.md.

## 2026-12-14: Part 2, report page with data and methods and Q1 to Q6

- **Asked:** "This is Part 2 of my website project. The deadline is very close, so for this round you do NOT need to wait for my approval of a plan — build it and open one pull request. ... GOAL OF THIS ROUND: replace index.html with a new site (a single long report-style page with clear sections), and build the data loading, the "Data and methods" section, and graded questions Q1 to Q6. ..." (full prompt includes the rules for every number, the six questions and their chart types, the Data and methods contents, and the request for scripts/verify_answers.py.)
- **Agent produced:** A new index.html with css/style.css and js/ files: the CSV is loaded once with PapaParse and kept in memory; Overview, Data and methods, and Q1–Q6 sections, each with a written answer, an ECharts chart (horizontal bar, dot plot, slope chart, diverging bar, box plot, bar) and a table view. scripts/verify_answers.py computes Q1–Q6 again with pandas. AGENTS.md now has "Graded rules" and a code layout section.
- **Checked or changed:** Ran verify_answers.py and compared every Q1–Q6 number with the values the page computed in a headless browser: all match. Caught and fixed: the chart axes first showed plain numbers (200,000 and 0.05) instead of $200K and +5%, because a shared axis style overwrote the formatter; the Q2 text said the median "moves from $370,000 to $370,000"; and on a phone, long campus names ran into the bars and the first and last names were hidden.

## 2026-12-14: Part 3, filters, key numbers, shareable links and Q7 to Q10

- **Asked:** "I merged PR #1. Next round: filters, key numbers, and Q7–Q10. Build it and open a new pull request; no need to wait for plan approval. IMPORTANT: Q1–Q6 must NOT change when any filter changes. ..." (full prompt lists the global filters, the key numbers, the Explore chart and sortable table, shareable links, Q7–Q10 with their own inputs, and the test settings for scripts/verify_answers.py.)
- **Agent produced:** An "Explore the sales" section with the global filter bar (campus area, city, year, bedrooms, price boxes, living-area dual slider synced with number boxes, garage/basement/fireplace with Unknown, Reset filters, Copy link), live key numbers, a median-price-by-city chart and a sortable city table with SVG sort icons. Q7–Q10 sections, each with its own inputs. All settings are stored in the page URL. js/state.js, js/filters.js and js/questions-interactive.js are new; Data and methods and AGENTS.md describe the new rules. verify_answers.py now also computes Q7–Q10 at the test settings and the key numbers for an example link.
- **Checked or changed:** Compared every Q7–Q10 number on the page (opened at each test setting) with the pandas output: all match. Opened the example link and checked every control was restored and the key numbers matched pandas (257 sales, $254,900). Changed several filters and confirmed Q1–Q6 results and text were identical before and after. Caught and fixed: the Explore chart was first drawn while its section was still hidden, so its width was 0 and the city names and title came out broken; my first example link (basement = Unknown) matched 0 sales, so I changed it to basement = Yes; the Q10 histogram's y-axis ended at an odd "435".

## 2026-12-14: Part 4, map filter, comparison, dark mode, responsive layout, Insights and README

- **Asked:** "I merged PR #2. Next round: the remaining required features, the Insights section and the README. Build it and open a new pull request; no need to wait for plan approval. Do not change how any Q1–Q10 number is computed. ..." (full prompt lists the Leaflet map filter, the side-by-side comparison, light and dark mode, the responsive checks at 375/768/1280px, Insights P1 and P2, and the README rewrite.)
- **Agent produced:**
  - A Leaflet map of the 11 campus areas: clicking a marker sets the campus filter, and the choice is kept in the URL.
  - A side-by-side comparison of two campus areas or two cities, with its picks in the URL.
  - A light/dark toggle saved in the browser. Every chart, the map tiles, inputs and tables switch with it.
  - Responsive fixes: collapsible filters on phones, tables that scroll inside their own box, and wrapped chart labels.
  - The Insights section: P1 with all numbers computed from the data, and P2 in my words.
  - A rewritten README.
  - `scripts/campus_landmarks.py` and `data/campus_landmarks.json`.
  - `verify_answers.py` now also checks the map tooltips, the comparison and the P1 numbers.
- **Checked or changed:**
  - The description sheet names each campus landmark but gives no coordinates, so the agent computed them from the data instead of typing them in. Every fitted point reproduces `miles_to_campus` to within 0.05 miles.
  - Q1–Q10 output is identical to the last round, on the site and in the pandas script.
  - No sideways scrolling at 375, 768 or 1280px in either theme.
  - Caught and fixed:
    - A word-wrapping rule split the "to" between the price boxes into "t / o".
    - The price-per-sq-ft comparison chart squeezed its bars, because an unrounded hidden axis label ($210.487…) took up the space.
    - The Q5 box plot's campus names overlapped on phones.
  - The README does not name the model, because the agent's own rules stop it from writing model names into pushed files. I can add it myself.

## 2026-12-14: Design round 1, palette, type scale, chart finish and map tiles

- **Asked:** "I merged PR #3. Now the design rounds. ... Do this as DESIGN ROUND 1 of 3, in its own pull request titled "Design round 1: ..." ... Do not change how any number is computed; re-run scripts/verify_answers.py and confirm the output is unchanged." (full prompt: audit every chart against one checklist, palette as CSS variables, type scale with tabular numbers, WCAG AA contrast in both themes, keyless Esri map tiles with an OSM fallback and a note when tiles fail, initial view fits all 11 markers.)
- **Agent produced:**
  - One palette in CSS variables (accent for answers, a contrast color for the opposite answer, neutrals for the rest) in light and dark. Charts read it through `CT.charts.setPalette()`; map markers, buttons, sliders and tables use only these variables. Stray hard-coded colors were removed.
  - A type scale (headings, body, small text, captions, labels, key numbers) with tabular numbers in tables, key numbers and answers.
  - Charts: tooltips styled like the site; short axis titles and fewer ticks on narrow screens; rotated labels when there are many categories; titles wrap instead of being cut off.
  - Map: Esri Canvas light/dark gray tiles with a place-name layer, "Tiles © Esri". If Esri fails it switches to OpenStreetMap (darkened in dark mode by a filter on the tile layer only). If tiles fail, a small note appears. The first view fits all 11 markers.
  - Before/after screenshots in docs/design/round1/.
- **Checked or changed:**
  - verify_answers.py output is byte-identical before and after. Q1–Q10 on the site are identical at every test setting.
  - Contrast: all text pairs reach at least 4.5:1 and input borders and chart marks at least 3:1, in both themes. Before, the orange (2.9–3.5:1), the input borders (1.7:1) and the Q5 "others" outline (3.0:1) failed.
  - Chart failures fixed at 375px: axis titles cut off (Q4, Q5, Q6, Q8), tick labels running together (Q5, Q6, Q10), Q3 right-hand labels cut off, Q4 and Q7 titles clipped, the Insights median label overlapping a tick. In dark mode the Q2 legend text used the default dark color.
  - No sideways scrolling at 375, 768 or 1280px in either theme.
  - The tile servers are blocked in the agent's test environment, so the map was tested with stand-in tiles for three cases: Esri works, Esri fails and OSM works, and everything fails. Please check the real tiles on the live site.

## 2026-12-14: Design round 2, controls, interactions and finishing touches

- **Asked:** "I merged PR #4. DESIGN ROUND 2 of 3 ... Do not change how any number is computed; re-run scripts/verify_answers.py and confirm the output is unchanged." (full prompt: style every control, hover and focus states, sortable header icons with aria-sort, a "Link copied" confirmation, loading and error states, empty states, proofreading, favicon.)
- **Agent produced:**
  - Every control is styled to match the site: dropdowns, number boxes, the two-handle range slider, Any/Yes/No/Unknown segmented buttons, the comparison mode switch, checkboxes (ready for later use), buttons, the dark-mode toggle, Copy link, Reset filters and Show/Hide filters.
  - Every control has a hover state and a 3px focus ring in the accent color that works in both themes. Map markers can be reached with Tab and pressed with Enter.
  - Sortable table headers have three SVG icons (unsorted, ascending, descending), the active column is highlighted, and `aria-sort` is set.
  - "Copy link" shows "Link copied" for about two seconds.
  - A loading card with a spinner and placeholders, and a friendly error card with a "Try again" button if the data fails to load.
  - One empty-state message ("No sales match these settings", what was asked, and a hint) for the key numbers, chart and table in Explore and for Q7 to Q10.
  - A favicon, and a proofread of the visible text.
- **Checked or changed:**
  - verify_answers.py output is byte-identical. The page numbers at every Q7–Q10 test setting are identical (two answer sentences in Q7 were reworded, numbers unchanged).
  - Tabbed through the whole page: the order follows the page. Caught and fixed three problems: the "Show filters" button was still a tab stop on wide screens, where it is hidden; the map markers failed to become tab stops (Leaflet had not drawn them yet, so the page did not finish loading); on desktop the word "Unknown" was cut off in the Yes/No buttons, so the three feature filters now sit on their own row.
  - Tested empty results for Explore (two cases), Q8 (two cases) and Q10: no charts or tables are drawn, and no "NaN" or "$0" appears. Q8 with a price range above $5,000,000 used to say "the minimum is above the maximum", which was wrong; it now says valid prices stop at $5,000,000. Q7 and Q9 always have sales, so their empty messages cannot be reached from the controls.
  - Tested the loading card with a slow file and the error card with a missing file.
  - Proofread: "median price" became "median sale price" and "price per square foot" became "price per sq ft", so each term has one wording. No placeholder text was found in the page, title, description or footer.
  - No sideways scrolling at 375, 768 or 1280px in either theme. All text still meets the contrast limits.

## 2026-12-14: Design round 3, layout, spacing, navigation and final review

- **Asked:** "I merged PR #5. DESIGN ROUND 3 of 3, the final round ... Do not change how any number is computed; re-run scripts/verify_answers.py and confirm the output is unchanged." (full prompt: one spacing scale, aligned left edges, clear section separation, a sticky navigation with the current section highlighted and a phone menu, a short intro, a footer with the citation, the GitHub link and "Built with Claude Code on the web", one layout for every Q section, and a pass/fail final review against the assignment checklist.)
- **Agent produced:**
  - A spacing scale in CSS variables (`--sp-1` to `--sp-8`: 4, 8, 12, 16, 24, 32, 48, 64 px). Every margin, padding and gap in the stylesheet now uses it, and one rule gives every block inside a section the same distance from the block above it.
  - A sticky navigation bar (`js/nav.js`): Overview, Explore, Map, Compare, Q1 to Q10, Insights, Data and methods. The section being read is highlighted. On screens up to 960px wide it collapses into a Menu button with the current section's name. Linked headings land below the bar, and scrolling is smooth (or instant for people who ask for reduced motion). The dark-mode toggle moved into this bar, as an icon.
  - A short intro under the page title, with the dataset facts (sales, cities, campus areas, date range) computed from the data.
  - A footer with the dataset citation, a link to the GitHub repository and "Built with Claude Code on the web".
  - Every section has the same header (small label, heading, intro line). Every Q section has the same order: label, question, inputs (Q7 to Q10 only), answer box, chart, table link. "Data and methods" moved to the end of the page so the page order matches the navigation order.
  - A final review against the assignment checklist, with pass/fail for every item in the pull request.
- **Checked or changed:**
  - verify_answers.py output is byte-identical. Q7–Q10 on the page are identical at all eight test settings (the Q1–Q6 and Q7–Q10 numbers did not change).
  - Clicked every navigation link at 1280, 768 and 375px: the right link is highlighted and the heading sits below the bar. Caught and fixed: the highlight did nothing at first because the Q links are added after the data loads; the dark-mode button overlapped "Data and methods", so the "Questions" label became hidden text; the Q buttons in the phone menu ran off the screen.
  - Final review found three small problems, all fixed: "1 sales" instead of "1 sale" in Q7, Q8 and Q10; Q10 said "1 sales cost"; and the Insights text said the median "hardly moves ($370,000 to $370,000)", which now reads "does not move at all".
  - Tried Q8 and Q10 with 0, negative numbers, decimals, blank boxes, 1e15 and amounts above $5,000,000: no errors, the scope is applied, and the page says so. The boundary values $10,000 and $5,000,000 match a pandas count.
  - No sideways scrolling at 375, 768 or 1280px in either theme. Contrast still has 0 failures.
