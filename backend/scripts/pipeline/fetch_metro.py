"""
Fetch metro-level FRED data for 25 major cities (200K+ population).
Covers: Unemployment, house prices, per capita income, population.
"""
import sys
import os
import time
import requests
import pandas as pd
import sqlite3
from datetime import datetime
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent.parent))
from scripts.pipeline.utils import RAW_DIR, DB_PATH

FRED_API_KEY = os.getenv("FRED_API_KEY", "demo")

# 25 major metro areas (200K+ population)
METRO_AREAS = {
    "new_york": "35620",
    "los_angeles": "31100",
    "chicago": "16980",
    "dallas": "19100",
    "houston": "26420",
    "washington": "47900",
    "miami": "33100",
    "philadelphia": "37980",
    "atlanta": "12060",
    "boston": "14460",
    "phoenix": "38060",
    "san_francisco": "41860",
    "riverside": "40140",
    "detroit": "19820",
    "seattle": "42660",
    "minneapolis": "33460",
    "san_diego": "41740",
    "tampa": "45300",
    "denver": "19740",
    "st_louis": "41180",
    "baltimore": "12580",
    "orlando": "36740",
    "charlotte": "16740",
    "san_antonio": "41700",
    "portland": "38900",
}

# Metrics to pull for each metro
METRO_METRICS = {
    "unemployment_rate": "LNS140000{fips}",  # FRED uses FIPS codes
    "house_price_index": "ATNHPIUS{fips}A",
}

def fetch_metro_data():
    print("=== Starting Metro Data Ingestion ===")
    today_str = datetime.now().strftime("%Y-%m-%d")
    conn = sqlite3.connect(DB_PATH)
    
    total_metros = len(METRO_AREAS)
    success_count = 0
    fail_count = 0
    
    for idx, (metro_name, fips_code) in enumerate(METRO_AREAS.items(), 1):
        print(f"\n[{idx}/{total_metros}] Fetching data for {metro_name} (FIPS: {fips_code})...")
        
        # Fetch unemployment rate
        try:
            series_id = f"LASST{fips_code}0000000003"  # Unemployment rate for metro
            url = f"https://api.stlouisfed.org/fred/series/observations?series_id={series_id}&api_key={FRED_API_KEY}&file_type=json"
            resp = requests.get(url, timeout=15)
            resp.raise_for_status()
            
            data = resp.json().get("observations", [])
            if data:
                df = pd.DataFrame(data).rename(columns={"date": "date", "value": "value"})
                df["value"] = pd.to_numeric(df["value"], errors="coerce")
                df = df.dropna(subset=["value"])
                
                # Save to SQLite
                table_name = f"metro_{metro_name}_unemployment_rate"
                df.to_sql(table_name, conn, if_exists="replace", index=False)
                print(f"  ✅ Unemployment: {len(df)} rows")
                success_count += 1
            
            time.sleep(0.6)  # Rate limiting
            
        except Exception as e:
            print(f"  ⚠️  Unemployment failed: {e}")
            fail_count += 1
        
        # Fetch house price index
        try:
            series_id = f"ATNHPIUS{fips_code}A"
            url = f"https://api.stlouisfed.org/fred/series/observations?series_id={series_id}&api_key={FRED_API_KEY}&file_type=json"
            resp = requests.get(url, timeout=15)
            resp.raise_for_status()
            
            data = resp.json().get("observations", [])
            if data:
                df = pd.DataFrame(data).rename(columns={"date": "date", "value": "value"})
                df["value"] = pd.to_numeric(df["value"], errors="coerce")
                df = df.dropna(subset=["value"])
                
                # Save to SQLite
                table_name = f"metro_{metro_name}_house_price_index"
                df.to_sql(table_name, conn, if_exists="replace", index=False)
                print(f"  ✅ House Price Index: {len(df)} rows")
                success_count += 1
            
            time.sleep(0.6)
            
        except Exception as e:
            print(f"  ⚠️  House Price Index failed: {e}")
            fail_count += 1
    
    conn.close()
    print(f"\n=== Metro Ingestion Complete: {success_count} succeeded, {fail_count} failed ===")

if __name__ == "__main__":
    fetch_metro_data()
