"""
Fetch FRED (Federal Reserve Economic Data) series.
Covers: Housing, Labor, Consumer, Credit, Inflation.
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

FRED_SERIES_CATALOG = {
    # 1. Housing & Local Denver Metro
    "housing_months_supply": "MSACSR",
    "housing_new_sales": "HSN1F",
    "housing_permits": "PERMIT",
    "housing_hpi_national": "CSUSHPINSA",
    "housing_hpi_denver": "DNXRSA",
    "housing_mortgage_30y": "MORTGAGE30US",
    
    # 2. Banking & Credit Stress
    "credit_yield_curve_10y2y": "T10Y2Y",
    "credit_card_delinquency": "DRCCLACBS",
    "credit_mortgage_delinquency": "DRSFRMACBS",
    "credit_high_yield_spread": "BAMLH0A0HYM2",
    
    # 3. Consumer Spending
    "consumer_real_pce": "PCEC96",
    "consumer_retail_sales": "RSAFS",
    "consumer_saving_rate": "PSAVERT",
    "consumer_revolving_debt": "REVOLSL",
    "consumer_sentiment": "UMCSENT",
    
    # 4. Labor & Construction
    "labor_unemployment_rate": "UNRATE",
    "labor_construction_jobs": "USCONS",
    "labor_weekly_claims": "ICSA",
    
    # 5. Inflation & Tech/CapEx
    "macro_cpi": "CPIAUCSL",
    "tech_business_capex": "PNFI",
    
    # 6. Housing Market Segmentation (Narrative Challenge Layer)
    # Level 1: First-Time Buyer Health Proxy (MBA Purchase vs Refi)
    "mba_purchase_index": "MBAWPU",
    "mba_refinance_index": "MBAWREFI",
    
    # Level 2: Price Mix Divergence (Repeat-sales vs Current Median)
    "case_shiller_national": "CSUSHPINSA",
    "census_median_sales_price": "MSPUS",
    
    # Level 3: Affordability (Real Income)
    "real_median_household_income": "MEHOINUSA672N",
    
    # Level 4: Per-Capita Context
    "housing_single_family_starts": "HOUST1F",
    "total_population": "POP",
}

def fetch_fred_series():
    print("=== Starting FRED Data Ingestion ===")
    today_str = datetime.now().strftime("%Y-%m-%d")
    conn = sqlite3.connect(DB_PATH)
    
    total_series = len(FRED_SERIES_CATALOG)
    success_count = 0
    fail_count = 0
    
    for idx, (table_name, series_id) in enumerate(FRED_SERIES_CATALOG.items(), 1):
        print(f"\n[{idx}/{total_series}] Fetching {table_name} ({series_id})...")
        
        try:
            url = f"https://api.stlouisfed.org/fred/series/observations?series_id={series_id}&api_key={FRED_API_KEY}&file_type=json"
            resp = requests.get(url, timeout=15)
            resp.raise_for_status()
            
            data = resp.json().get("observations", [])
            if not data:
                print(f"  ⚠️  No data returned for {series_id}")
                fail_count += 1
                continue
            
            df = pd.DataFrame(data).rename(columns={"date": "date", "value": "value"})
            df["value"] = pd.to_numeric(df["value"], errors="coerce")
            df = df.dropna(subset=["value"])
            
            # Save raw CSV
            raw_path = RAW_DIR / f"fred_{series_id}_{today_str}.csv"
            df.to_csv(raw_path, index=False)
            
            # Load to SQLite
            df.to_sql(table_name, conn, if_exists="replace", index=False)
            print(f"  ✅ Loaded {len(df)} rows")
            success_count += 1
            
            # Rate limiting: FRED allows 120 requests/minute
            if idx < total_series:
                time.sleep(0.6)  # ~100 requests/minute, safe margin
                
        except requests.exceptions.HTTPError as e:
            print(f"  ❌ HTTP Error: {e}")
            fail_count += 1
        except Exception as e:
            print(f"  ❌ Failed: {e}")
            fail_count += 1
    
    conn.close()
    print(f"\n=== FRED Ingestion Complete: {success_count} succeeded, {fail_count} failed ===")

if __name__ == "__main__":
    fetch_fred_series()
