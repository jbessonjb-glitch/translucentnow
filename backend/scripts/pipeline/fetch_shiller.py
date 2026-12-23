"""
Fetch and parse Robert Shiller's historical data from Yale.
Covers: CAPE ratio, S&P 500, dividends, earnings back to 1871.
"""
import sys
import requests
import pandas as pd
import sqlite3
import numpy as np
from datetime import datetime
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent.parent))
from scripts.pipeline.utils import RAW_DIR, DB_PATH

SHILLER_URLS = {
    "ie_data": "http://www.econ.yale.edu/~shiller/data/ie_data.xls",
    "housing_longrun": "http://www.econ.yale.edu/~shiller/data/Fig3-1.xls"
}

def fetch_and_parse_shiller():
    print("=== Starting Shiller Data Ingestion ===")
    today_str = datetime.now().strftime("%Y-%m-%d")
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
    
    conn = sqlite3.connect(DB_PATH)
    
    # 1. Fetch and parse IE Data (CAPE, S&P 500)
    print("\n[1/2] Fetching Shiller IE Data (CAPE)...")
    try:
        resp = requests.get(SHILLER_URLS["ie_data"], headers=headers, timeout=30)
        resp.raise_for_status()
        
        raw_path = RAW_DIR / f"shiller_ie_data_{today_str}.xls"
        raw_path.write_bytes(resp.content)
        print(f"  ✅ Saved raw file: {raw_path.name}")
        
        df = pd.read_excel(raw_path, sheet_name="Data", skiprows=7)
        df = df[pd.to_numeric(df["Date"], errors="coerce").notnull()].copy()
        
        years = df["Date"].astype(int)
        months = pd.to_numeric((df["Date"] - years) * 100, errors="coerce").fillna(1).astype(int)
        months = months.replace(0, 1)
        df["date"] = pd.to_datetime(dict(year=years, month=months, day=1)).dt.strftime("%Y-%m-%d")
        
        cape_col = [c for c in df.columns if "CAPE" in str(c).upper()]
        cape_target = cape_col[0] if cape_col else df.columns[12]
        
        clean_df = pd.DataFrame({
            "date": df["date"],
            "sp500_price": pd.to_numeric(df.iloc[:, 1], errors="coerce"),
            "sp500_dividend": pd.to_numeric(df.iloc[:, 2], errors="coerce"),
            "sp500_earnings": pd.to_numeric(df.iloc[:, 3], errors="coerce"),
            "cpi": pd.to_numeric(df.iloc[:, 4], errors="coerce"),
            "treasury_10y_rate": pd.to_numeric(df.iloc[:, 6], errors="coerce"),
            "real_sp500_price": pd.to_numeric(df.iloc[:, 7], errors="coerce"),
            "shiller_cape": pd.to_numeric(df[cape_target], errors="coerce"),
        }).dropna(subset=["date", "shiller_cape"])
        
        clean_df.to_sql("shiller_equities_cape", conn, if_exists="replace", index=False)
        print(f"  ✅ Loaded {len(clean_df)} rows into 'shiller_equities_cape'")
        
    except Exception as e:
        print(f"  ❌ Failed to fetch/parse IE Data: {e}")

    # 2. Fetch and parse Housing Long-Run Data
    print("\n[2/2] Fetching Shiller Housing Long-Run Data...")
    try:
        resp = requests.get(SHILLER_URLS["housing_longrun"], headers=headers, timeout=30)
        resp.raise_for_status()
        
        raw_path = RAW_DIR / f"shiller_housing_longrun_{today_str}.xls"
        raw_path.write_bytes(resp.content)
        print(f"  ✅ Saved raw file: {raw_path.name}")
        
        df = pd.read_excel(raw_path, sheet_name="Data", skiprows=6)
        df = df[pd.to_numeric(df.iloc[:, 0], errors="coerce").notnull()].copy()
        
        clean_df = pd.DataFrame({
            "year_date": pd.to_numeric(df.iloc[:, 0], errors="coerce"),
            "real_home_price_idx": pd.to_numeric(df.iloc[:, 1], errors="coerce"),
            "building_cost_idx": pd.to_numeric(df.iloc[:, 2], errors="coerce"),
            "us_population_millions": pd.to_numeric(df.iloc[:, 3], errors="coerce"),
            "long_interest_rate": pd.to_numeric(df.iloc[:, 4], errors="coerce"),
        }).dropna(subset=["year_date", "real_home_price_idx"])
        
        clean_df.to_sql("shiller_housing_longrun", conn, if_exists="replace", index=False)
        print(f"  ✅ Loaded {len(clean_df)} rows into 'shiller_housing_longrun'")
        
    except Exception as e:
        print(f"  ❌ Failed to fetch/parse Housing Data: {e}")
    
    conn.close()
    print("\n=== Shiller Ingestion Complete ===")

if __name__ == "__main__":
    fetch_and_parse_shiller()
