# Home Prices in 18 College Towns

A one-page data report on 35,442 home sales around 11 university campuses, with an interactive explorer.
Every number on the page is computed in your browser from the dataset when the page loads.

**Live site:** https://lynn-cao0.github.io/College-Town-Home-Sales/

## What the site answers

- **Q1** Which city has the highest median sale price?
- **Q2** Where is the mean sale price furthest above the median, and why?
- **Q3** Which cities change rank by mean price once impossible prices are removed?
- **Q4** How did each campus area's median price change from 2024 to 2025?
- **Q5** Where do homes go under contract fastest and slowest?
- **Q6** Where is the property tax burden highest and lowest?
- **Q7–Q10** Interactive questions with their own inputs: the cheapest city for a number of bedrooms, the fastest city in a price range,
  the busiest month for a city and year, and the median distance to campus on a budget.

There is also:

- An **Explore** section: a map of the campuses that filters the page, a filter bar, live key numbers, a chart and a sortable table.
- A **side-by-side comparison** of any two campus areas or cities.
- An **Insights** section on data quality and on building the site with a coding agent.
- A sticky navigation bar (a menu on phones) that highlights the section you are reading.

Filters, comparison picks and question inputs are saved in the page address, so a copied link opens the same view.
The page has light and dark modes and works on phones.

## Data rules

The full rules are in the site's "Data and methods" section and in `AGENTS.md`. In brief:

- **Valid price** = a sale price from $10,000 to $5,000,000, inclusive. This removes 71 of 35,442 rows. Q2, Q3 and Q9 use all rows on purpose.
- **City** = city and state together (18 cities). **Campus area** = the `university` column (11 areas).
- **Days on market** = `contract_date` − `list_date`, only when both dates exist. A blank date is unknown, never zero.
- **Medians** are used unless a question asks for the mean. Ties are always reported.
- **Rows are never removed for sharing an address.** `listing_id` is the key.
- **Q6 tax burden** = sum of annual tax ÷ sum of sale price, over valid-price sales with a tax above $0 and below 10% of the price.
- **Campus landmark coordinates** for the map are computed from the data by `scripts/campus_landmarks.py`. They are written to
  `data/campus_landmarks.json`, because the description sheet names the landmarks but does not give their coordinates.

## Checking the numbers

`scripts/verify_answers.py` recomputes Q1–Q10, the map tooltips, the comparison and the Insights numbers independently with pandas.
Its output is pasted into each pull request so it can be compared with the site.

```bash
python3 scripts/verify_answers.py
```

## How it was built

Built with Claude Code on the web: Claude Opus 5.5 for the analysis, features and design round 1, and Claude Sonnet 5.5 for design rounds 2 and 3. (Anthropic's AI coding agent), directed by prompts. Every round is recorded in `AGENT_LOG.md`.

- Plain HTML, CSS and JavaScript, published as-is by GitHub Pages (`.github/workflows/pages.yml`)
- [PapaParse](https://www.papaparse.com/) to load the CSV
- [Apache ECharts](https://echarts.apache.org/) for the charts
- [Leaflet](https://leafletjs.com/) for the map, with keyless Esri Canvas basemap tiles (Tiles © Esri), falling back to OpenStreetMap tiles
- [Google Fonts](https://fonts.google.com/): Fraunces, Source Sans 3 and IBM Plex Mono
- pandas and NumPy for the check scripts

| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/` | The site |
| `data/college_town_home_sales.csv` | The dataset the site reads (also as `.xlsx`, `.sqlite`, `.duckdb`, `.parquet`; none are edited) |
| `data/campus_landmarks.json` | Campus landmark coordinates, made by `scripts/campus_landmarks.py` |
| `docs/data_description_sheet.md` | What every column means, and known problems in the data |
| `scripts/` | The check script and the landmark script |
| `AGENTS.md`, `AGENT_LOG.md` | Instructions for the coding agent, and the log of each round |

## Citation

College-town home sales dataset, version 1.0 (2026). University of Illinois-Deloitte Foundation Center for Business Emerging Technologies. Data collected March 2026.
