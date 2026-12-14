"""Estimate each campus landmark's coordinates from the data and write data/campus_landmarks.json.

The description sheet names one landmark per campus (Foellinger Auditorium, the Diag, Bascom Hill, ...)
but does not list their coordinates. Every row's miles_to_campus is the straight-line distance from the
home's latitude/longitude to its campus landmark, so the landmark is the point whose distance to every
home best matches miles_to_campus. This script finds that point by least squares (Gauss-Newton on the
great-circle distance), starting from the home nearest to campus.

Run from the repository root:
    python3 scripts/campus_landmarks.py

Reads data/college_town_home_sales.csv (never modifies it). The map on the site reads the JSON file.
"""
import json

import numpy as np
import pandas as pd

R_MILES = 3958.8  # mean Earth radius
CSV = "data/college_town_home_sales.csv"
OUT = "data/campus_landmarks.json"

df = pd.read_csv(CSV, dtype={"zipcode": str, "county_fips": str, "parcel_number": str, "listing_id": str})


def dist(lat0, lon0, lat, lon):
    """Great-circle (haversine) distance in miles, vectorised over lat/lon arrays."""
    p0, p, dl = np.radians(lat0), np.radians(lat), np.radians(lon - lon0)
    a = np.sin((p - p0) / 2) ** 2 + np.cos(p0) * np.cos(p) * np.sin(dl / 2) ** 2
    return 2 * R_MILES * np.arcsin(np.sqrt(np.clip(a, 0, 1)))


def fit(lat, lon, miles):
    start = np.argmin(miles)
    x = np.array([lat[start], lon[start]], dtype=float)
    for _ in range(50):
        f = dist(x[0], x[1], lat, lon) - miles
        h = 1e-6
        j = np.column_stack([(dist(x[0] + h, x[1], lat, lon) - dist(x[0] - h, x[1], lat, lon)) / (2 * h),
                             (dist(x[0], x[1] + h, lat, lon) - dist(x[0], x[1] - h, lat, lon)) / (2 * h)])
        step, *_ = np.linalg.lstsq(j, -f, rcond=None)
        x += step
        if np.abs(step).max() < 1e-9:
            break
    resid = dist(x[0], x[1], lat, lon) - miles
    return x, resid


out = []
print(f"{'Campus area':50s} {'lat':>10s} {'lon':>11s}  rows  RMS error  max error (miles)")
for uni, g in sorted(df.groupby("university"), key=lambda t: t[0]):
    (lat, lon), resid = fit(g["latitude"].to_numpy(), g["longitude"].to_numpy(), g["miles_to_campus"].to_numpy())
    rms, mx = float(np.sqrt(np.mean(resid ** 2))), float(np.abs(resid).max())
    print(f"{uni:50s} {lat:10.5f} {lon:11.5f} {len(g):5d}  {rms:9.3f}  {mx:9.3f}")
    out.append({"university": uni, "lat": round(float(lat), 5), "lon": round(float(lon), 5),
                "rows": int(len(g)), "rms_error_miles": round(rms, 3), "max_error_miles": round(mx, 3)})

with open(OUT, "w") as fh:
    json.dump({"note": "Estimated by scripts/campus_landmarks.py from latitude, longitude and miles_to_campus.",
               "campuses": out}, fh, indent=2)
print(f"\nWrote {OUT}")
