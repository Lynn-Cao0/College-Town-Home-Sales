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
