"""Independent check of graded questions Q1-Q6, computed with pandas.

Run from the repository root:
    python3 scripts/verify_answers.py

Reads data/college_town_home_sales.csv (never modifies it) and prints every
number the site shows for Q1-Q6, so the two can be compared line by line.
Rules follow AGENTS.md "Graded rules".
"""
import pandas as pd

CSV = "data/college_town_home_sales.csv"
TEXT_COLS = {"zipcode": str, "county_fips": str, "parcel_number": str, "listing_id": str}

df = pd.read_csv(CSV, dtype=TEXT_COLS)
df["city_state"] = df["city"] + ", " + df["state"]
df["sale_dt"] = pd.to_datetime(df["sale_date"])
df["year"] = df["sale_dt"].dt.year
valid = df[(df["sale_price"] >= 10_000) & (df["sale_price"] <= 5_000_000)].copy()


def money(x):
    return f"${x:,.0f}"


def pct(x, d=1):
    return f"{x * 100:.{d}f}%"


def ties(series, which):
    target = series.max() if which == "max" else series.min()
    return sorted(series[series == target].index)


print(f"Rows: {len(df):,}   Valid-price rows ($10,000-$5,000,000): {len(valid):,}   "
      f"Cities: {df['city_state'].nunique()}   Campus areas: {df['university'].nunique()}")

# Q1 ---------------------------------------------------------------------
print("\nQ1. Median sale price by city (valid prices)")
q1 = valid.groupby("city_state")["sale_price"].agg(["median", "count"]).sort_values("median", ascending=False)
for c, r in q1.iterrows():
    print(f"  {c:22s} {money(r['median']):>12s}  (n={int(r['count']):,})")
print("  Highest:", ", ".join(ties(q1["median"], "max")))

# Q2 ---------------------------------------------------------------------
print("\nQ2. Mean vs median by city (ALL rows), gap = (mean - median) / median")
q2 = df.groupby("city_state")["sale_price"].agg(["mean", "median", "count", "max"])
q2["gap"] = (q2["mean"] - q2["median"]) / q2["median"]
q2 = q2.sort_values("gap", ascending=False)
for c, r in q2.iterrows():
    print(f"  {c:22s} mean {money(r['mean']):>12s}  median {money(r['median']):>10s}  gap {pct(r['gap']):>7s}")
top = ties(q2["gap"], "max")
print("  Largest gap:", ", ".join(top))
for c in top:
    sub = df[df["city_state"] == c].sort_values("sale_price", ascending=False)
    print(f"  Top 5 sales in {c}:")
    for _, r in sub.head(5).iterrows():
        print(f"    {money(r['sale_price']):>14s}  {r['address_street']}  ({r['sale_date']})  id={r['listing_id']}")
    print(f"  Lowest 3 sales in {c}: " + ", ".join(money(v) for v in sub["sale_price"].tail(3)[::-1]))
    rest = sub.iloc[1:]
    print(f"  Without the single largest sale: mean {money(rest['sale_price'].mean())}, median {money(rest['sale_price'].median())}")
    v = sub[(sub["sale_price"] >= 10_000) & (sub["sale_price"] <= 5_000_000)]
    print(f"  Mean with valid prices only: {money(v['sale_price'].mean())}  "
          f"(rows outside rule: {len(sub) - len(v)})")

# Q3 ---------------------------------------------------------------------
print("\nQ3. Rank by mean sale price: all rows vs valid prices (1 = highest)")
m_all = df.groupby("city_state")["sale_price"].mean()
m_val = valid.groupby("city_state")["sale_price"].mean()
q3 = pd.DataFrame({"mean_all": m_all, "mean_valid": m_val})
q3["rank_all"] = q3["mean_all"].rank(ascending=False, method="min").astype(int)
q3["rank_valid"] = q3["mean_valid"].rank(ascending=False, method="min").astype(int)
q3["change"] = q3["rank_all"] - q3["rank_valid"]  # positive = moved up
q3 = q3.sort_values("rank_all")
for c, r in q3.iterrows():
    print(f"  {c:22s} all #{int(r['rank_all']):>2d} {money(r['mean_all']):>12s}   "
          f"valid #{int(r['rank_valid']):>2d} {money(r['mean_valid']):>12s}   change {int(r['change']):+d}")
moved = q3[q3["change"] != 0]
print("  Cities that change rank:")
for c, r in moved.iterrows():
    d = "up" if r["change"] > 0 else "down"
    print(f"    {c}: #{int(r['rank_all'])} -> #{int(r['rank_valid'])} ({d} {abs(int(r['change']))})")

# Q4 ---------------------------------------------------------------------
print("\nQ4. Median sale price 2024 -> 2025 by campus area (valid prices, year of sale_date)")
y = valid[valid["year"].isin([2024, 2025])]
q4 = y.groupby(["university", "year"])["sale_price"].median().unstack()
n4 = y.groupby(["university", "year"])["sale_price"].size().unstack()
q4["pct"] = (q4[2025] - q4[2024]) / q4[2024]
q4 = q4.sort_values("pct", ascending=False)
for u, r in q4.iterrows():
    print(f"  {u:50s} 2024 {money(r[2024]):>10s} (n={n4.loc[u, 2024]:,})  "
          f"2025 {money(r[2025]):>10s} (n={n4.loc[u, 2025]:,})  change {r['pct'] * 100:+.1f}%")
print("  Largest increase:", ", ".join(ties(q4["pct"], "max")))
print("  Decreases:", ", ".join(q4[q4["pct"] < 0].index) or "none")

# Q5 ---------------------------------------------------------------------
print("\nQ5. Median days on market by campus area (valid prices, both dates present)")
d = valid[valid["list_date"].notna() & valid["contract_date"].notna()].copy()
d["dom"] = (pd.to_datetime(d["contract_date"]) - pd.to_datetime(d["list_date"])).dt.days
q5 = d.groupby("university")["dom"].agg(["median", "count"]).sort_values("median", ascending=False)
q5["q1"] = d.groupby("university")["dom"].quantile(0.25)
q5["q3"] = d.groupby("university")["dom"].quantile(0.75)
for u, r in q5.iterrows():
    print(f"  {u:50s} median {r['median']:>5.1f} days  (IQR {r['q1']:.1f}-{r['q3']:.1f}, n={int(r['count']):,})")
print(f"  Rows used: {len(d):,}")
print("  Slowest:", ", ".join(ties(q5["median"], "max")))
print("  Fastest:", ", ".join(ties(q5["median"], "min")))

# Q6 ---------------------------------------------------------------------
print("\nQ6. Total tax burden = sum(tax) / sum(price) by campus area")
t = valid[(valid["tax_annual_amount"] > 0) & (valid["tax_annual_amount"] < 0.10 * valid["sale_price"])]
q6 = t.groupby("university").agg(tax=("tax_annual_amount", "sum"), price=("sale_price", "sum"),
                                  n=("sale_price", "size"))
q6["burden"] = q6["tax"] / q6["price"]
q6 = q6.sort_values("burden", ascending=False)
for u, r in q6.iterrows():
    print(f"  {u:50s} {pct(r['burden'], 2):>7s}  (n={int(r['n']):,})")
print(f"  Rows used: {len(t):,}")
print("  Highest:", ", ".join(ties(q6["burden"], "max")))
print("  Lowest:", ", ".join(ties(q6["burden"], "min")))

# Q7-Q10 at the test settings ---------------------------------------------
PMIN, PMAX = 10_000, 5_000_000
cities = sorted(df["city_state"].unique())
MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]
dfd = df.copy()
dfd["dom"] = (pd.to_datetime(dfd["contract_date"]) - pd.to_datetime(dfd["list_date"])).dt.days


def per_city(sub, col, label):
    """Median of col and count per city, every city listed (0 = 'no sales')."""
    g = sub.groupby("city_state")[col].agg(["median", "count"]).reindex(cities)
    g["count"] = g["count"].fillna(0).astype(int)
    g = g.sort_values(["median", "count"], na_position="last")
    for c, r in g.iterrows():
        v = "no sales" if r["count"] == 0 else label(r["median"])
        print(f"  {c:22s} {v:>12s}  (n={int(r['count']):,})")
    has = g[g["count"] > 0]
    return ties(has["median"], "min") if len(has) else []


for beds in (3, 5):
    print(f"\nQ7. Median sale price by city, exactly {beds} bedrooms (valid prices)")
    low = per_city(valid[valid["beds"] == beds], "sale_price", money)
    print(f"  Rows: {int((valid['beds'] == beds).sum()):,}   Lowest:", ", ".join(low))

for lo_in, hi_in in ((200_000, 400_000), (400_000, 400_000)):
    lo, hi = max(lo_in, PMIN), min(hi_in, PMAX)
    print(f"\nQ8. Median days on market by city, price {money(lo)} to {money(hi)} inclusive (valid prices, both dates)")
    sub = dfd[(dfd["sale_price"] >= lo) & (dfd["sale_price"] <= hi) & dfd["dom"].notna()]
    fast = per_city(sub, "dom", lambda v: f"{v:g} days")
    print(f"  Rows: {len(sub):,}   Shortest:", ", ".join(fast))

for city, year in (("Champaign, IL", 2025), ("Davis, CA", 2024)):
    print(f"\nQ9. Sales per month, {city}, {year} (all rows with a sale_date, no price rule)")
    sub = df[(df["city_state"] == city) & (df["year"] == year)]
    counts = sub["sale_dt"].dt.month.value_counts().reindex(range(1, 13), fill_value=0)
    for m, n in counts.items():
        print(f"  {MONTHS[m - 1]:10s} {n:>4d}")
    best = counts.max()
    print(f"  Total: {counts.sum():,}   Busiest: " + ", ".join(MONTHS[m - 1] for m in counts[counts == best].index) + f" ({best})")

for campus, budget, min_beds in (("University of Illinois Urbana-Champaign", 300_000, 3),
                                 ("University of Michigan", 6_000_000, 4)):
    cap = min(budget, PMAX)
    sub = valid[(valid["university"] == campus) & (valid["sale_price"] <= cap)
                & valid["beds"].notna() & (valid["beds"] >= min_beds)]
    print(f"\nQ10. {campus}, budget {money(budget)} (applied: {money(cap)}), at least {min_beds} bedrooms")
    print(f"  Sales: {len(sub):,}   Median miles to campus: {sub['miles_to_campus'].median():.2f}"
          f"   (range {sub['miles_to_campus'].min():.1f} to {sub['miles_to_campus'].max():.1f})")

# Key numbers for the example shareable link ---------------------------------
print("\nKey numbers for the example link: UIUC campus area, 2025, 3 bedrooms, max price $400,000,")
print("living area 1,000-2,500 sq ft, garage = Yes, basement = Yes")
f = valid[(valid["university"] == "University of Illinois Urbana-Champaign") & (valid["year"] == 2025)
          & (valid["beds"] == 3) & (valid["sale_price"] <= 400_000)
          & valid["living_area_sqft"].between(1000, 2500) & (valid["has_garage"] == 1)
          & (valid["has_basement"] == 1)].copy()
f["dom"] = (pd.to_datetime(f["contract_date"]) - pd.to_datetime(f["list_date"])).dt.days
ppsf = f.loc[f["living_area_sqft"] > 0, "sale_price"] / f.loc[f["living_area_sqft"] > 0, "living_area_sqft"]
print(f"  Sales: {len(f):,}   Median price: {money(f['sale_price'].median())}   "
      f"Median days on market: {f['dom'].median():g} (n={f['dom'].notna().sum():,})   "
      f"Median $/sq ft: {money(ppsf.median())} (n={len(ppsf):,})")

# Map tooltips, comparison defaults and Insights P1 ---------------------------
print("\nMap tooltips: valid-price sales and median sale price per campus area")
for u, g in valid.groupby("university"):
    print(f"  {u:50s} {len(g):>6,}  {money(g['sale_price'].median()):>10s}")


def place_stats(col, name):
    g = valid[valid[col] == name]
    dom = (pd.to_datetime(g["contract_date"]) - pd.to_datetime(g["list_date"])).dt.days.dropna()
    a = g[g["living_area_sqft"] > 0]
    return (f"median {money(g['sale_price'].median())}, sales {len(g):,}, days on market {dom.median():g} (n={len(dom):,}), "
            f"$/sq ft {money((a['sale_price'] / a['living_area_sqft']).median())} (n={len(a):,}), "
            f"miles {g['miles_to_campus'].median():.1f}")


print("\nComparison defaults (valid prices)")
for col, name in (("university", "University of Illinois Urbana-Champaign"), ("university", "Purdue University"),
                  ("city_state", "Champaign, IL"), ("city_state", "Urbana, IL")):
    print(f"  {name}: {place_stats(col, name)}")

print("\nInsights P1 (Athens, GA)")
ath = df[df["city_state"] == "Athens, GA"].sort_values("sale_price", ascending=False)
means_all = df.groupby("city_state")["sale_price"].mean()
means_wo = means_all.copy(); means_wo["Athens, GA"] = ath["sale_price"].iloc[1:].mean()
means_val = valid.groupby("city_state")["sale_price"].mean()
for label, rows, means in (("All rows", ath, means_all), ("Without the largest sale", ath.iloc[1:], means_wo),
                           ("Valid prices only", ath[(ath["sale_price"] >= PMIN) & (ath["sale_price"] <= PMAX)], means_val)):
    m, md = rows["sale_price"].mean(), rows["sale_price"].median()
    rank = int((means > means["Athens, GA"]).sum()) + 1
    print(f"  {label:26s} sales {len(rows):,}  mean {money(m)}  median {money(md)}  gap {pct((m - md) / md)}  rank #{rank}")
print(f"  Rows removed by the price rule: {len(df) - len(valid)} ({(df['sale_price'] < PMIN).sum()} below, {(df['sale_price'] > PMAX).sum()} above)")
