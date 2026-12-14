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
