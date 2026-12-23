"""
Feature engineering: Z-scores, YoY growth, inflation adjustment.
PLUS: Narrative-challenging segmentation metrics (Levels 1-4).
"""
import sys
import sqlite3
import pandas as pd
import numpy as np
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent.parent))
from scripts.pipeline.utils import DB_PATH, PROCESSED_DIR, calculate_zscore, calculate_yoy_growth

def engineer_features():
    print("=== Starting Feature Engineering ===")
    conn = sqlite3.connect(DB_PATH)
    
    print("\n[1/6] Fetching and joining core macroeconomic series...")
    query = """
    SELECT 
        h.date,
        h.value as months_supply,
        m.value as mortgage_rate,
        u.value as unemployment_rate,
        c.value as cpi
    FROM housing_months_supply h
    LEFT JOIN housing_mortgage_30y m ON h.date = m.date
    LEFT JOIN labor_unemployment_rate u ON h.date = u.date
    LEFT JOIN macro_cpi c ON h.date = c.date
    ORDER BY h.date
    """
    
    df = pd.read_sql_query(query, conn)
    df["date"] = pd.to_datetime(df["date"])
    df = df.set_index("date").sort_index()
    df = df.dropna(subset=["months_supply", "mortgage_rate", "unemployment_rate", "cpi"])
    print(f"  ✅ Joined {len(df)} months of aligned data.")

    print("\n[2/6] Calculating Year-over-Year (YoY) Growth Rates...")
    df["mortgage_rate_yoy_diff"] = df["mortgage_rate"].diff(12)
    df["unemployment_yoy_diff"] = df["unemployment_rate"].diff(12)
    
    print("\n[3/6] Calculating Z-Scores...")
    df["z_months_supply"] = calculate_zscore(df["months_supply"])
    df["z_mortgage_rate"] = calculate_zscore(df["mortgage_rate"])
    df["z_unemployment_rate"] = calculate_zscore(df["unemployment_rate"])
    
    print("\n[4/6] Calculating Real (Inflation-Adjusted) Metrics...")
    df["cpi_yoy_inflation"] = calculate_yoy_growth(df["cpi"])
    df["real_mortgage_rate_approx"] = df["mortgage_rate"] - df["cpi_yoy_inflation"]

    # ===== NEW: NARRATIVE-CHALLENGING SEGMENTATION METRICS =====
    print("\n[5/6] Loading and calculating NARRATIVE-CHALLENGING segmentation metrics...")
    
    def load_monthly(table_name, value_col="value"):
        try:
            df_temp = pd.read_sql_query(f"SELECT date, {value_col} FROM {table_name}", conn)
            df_temp["date"] = pd.to_datetime(df_temp["date"])
            df_temp["month"] = df_temp["date"].dt.to_period("M")
            # For weekly data like MBA, resample to monthly mean to align with other series
            df_temp = df_temp.set_index("date").resample("ME").mean().reset_index()
            df_temp["month"] = df_temp["date"].dt.to_period("M")
            df_temp = df_temp.rename(columns={value_col: table_name})
            return df_temp[["month", table_name]].dropna().drop_duplicates("month")
        except Exception:
            return pd.DataFrame()
    
    df["month"] = df.index.to_period("M")
    
    # LEVEL 1: First-Time Buyer Health (MBA Purchase vs Refi Proxy)
    print("  📊 Level 1: First-Time Buyer Health (MBA Purchase Index)...")
    purchase = load_monthly("mba_purchase_index")
    refi = load_monthly("mba_refinance_index")
    
    if not purchase.empty and not refi.empty:
        mba_df = purchase.merge(refi, on="month", how="inner")
        # Calculate Purchase/Refi ratio. Low ratio = existing homeowners dominating via refis/cash-out.
        mba_df["purchase_refi_ratio"] = mba_df["mba_purchase_index"] / (mba_df["mba_refinance_index"] + 1) # +1 to avoid div by zero
        mba_df["z_purchase_refi_ratio"] = calculate_zscore(mba_df["purchase_refi_ratio"])
        
        # Flag crisis when ratio is >1.5 std devs below mean
        mba_df["first_time_buyer_crisis"] = mba_df["z_purchase_refi_ratio"] < -1.5
        
        df = df.merge(mba_df[["month", "purchase_refi_ratio", "z_purchase_refi_ratio", "first_time_buyer_crisis"]], on="month", how="left")
        
        # Hardcode NAR benchmark for narrative generation
        nar_historical_norm = 0.40 # 40% first-time buyer share pre-2008
        nar_current_low = 0.22     # 22% first-time buyer share recent low
        
        print(f"    ✅ Purchase/Refi Ratio Z-Score: {df['z_purchase_refi_ratio'].iloc[-1]:+.2f}")
        if df['first_time_buyer_crisis'].iloc[-1]:
            print(f"    🚨 NARRATIVE FLAG: Market bifurcated. Purchase activity at historic lows, aligning with NAR's drop to ~{int(nar_current_low*100)}% first-time buyer share (vs {int(nar_historical_norm*100)}% norm).")
    
    # LEVEL 2: Price Mix Divergence (Case-Shiller vs Census Median)
    print("  📊 Level 2: Price Mix Divergence...")
    cs = load_monthly("case_shiller_national")
    msp = load_monthly("census_median_sales_price")
    
    if not cs.empty and not msp.empty:
        price_df = cs.merge(msp, on="month", how="inner")
        price_df["cs_yoy_growth"] = price_df["case_shiller_national"].pct_change(12) * 100
        price_df["msp_yoy_growth"] = price_df["census_median_sales_price"].pct_change(12) * 100
        price_df["price_mix_divergence"] = price_df["msp_yoy_growth"] - price_df["cs_yoy_growth"]
        price_df["z_price_mix_divergence"] = calculate_zscore(price_df["price_mix_divergence"])
        price_df["luxury_mix_flag"] = price_df["z_price_mix_divergence"] > 1.5
        
        df = df.merge(price_df[["month", "price_mix_divergence", "z_price_mix_divergence", "luxury_mix_flag"]], on="month", how="left")
        print(f"    ✅ Price mix divergence: {df['price_mix_divergence'].iloc[-1]:+.2f}% (Z={df['z_price_mix_divergence'].iloc[-1]:+.2f})")
    
    # LEVEL 3: Affordability (Real Income vs Mortgage Cost)
    print("  📊 Level 3: Affordability Normalization...")
    income = load_monthly("real_median_household_income")
    
    if not income.empty:
        afford_df = income.copy()
        afford_df = afford_df.merge(df[["month", "mortgage_rate"]].dropna().drop_duplicates("month"), on="month", how="left")
        afford_df["affordability_stress_index"] = afford_df["mortgage_rate"] / (afford_df["real_median_household_income"] / 1000)
        afford_df["z_affordability_stress"] = calculate_zscore(afford_df["affordability_stress_index"])
        afford_df["affordability_crisis"] = afford_df["z_affordability_stress"] > 1.5
        
        df = df.merge(afford_df[["month", "affordability_stress_index", "z_affordability_stress", "affordability_crisis"]], on="month", how="left")
        print(f"    ✅ Affordability stress index: {df['affordability_stress_index'].iloc[-1]:.2f} (Z={df['z_affordability_stress'].iloc[-1]:+.2f})")
    
    # LEVEL 4: Per-Capita Context (Starts per 1000 People)
    print("  📊 Level 4: Per-Capita Context...")
    starts = load_monthly("housing_single_family_starts")
    pop = load_monthly("total_population")
    
    if not starts.empty and not pop.empty:
        popcapita_df = starts.merge(pop, on="month", how="inner")
        popcapita_df["starts_per_1000"] = (popcapita_df["housing_single_family_starts"] / popcapita_df["total_population"]) * 1000
        popcapita_df["z_starts_per_1000"] = calculate_zscore(popcapita_df["starts_per_1000"])
        popcapita_df["underbuilding_flag"] = popcapita_df["z_starts_per_1000"] < -1.0
        
        df = df.merge(popcapita_df[["month", "starts_per_1000", "z_starts_per_1000", "underbuilding_flag"]], on="month", how="left")
        print(f"    ✅ Housing starts per 1000 people: {df['starts_per_1000'].iloc[-1]:.2f} (Z={df['z_starts_per_1000'].iloc[-1]:+.2f})")
    
    # Clean up and prepare for export
    if "month" in df.columns:
        df = df.drop(columns=["month"])
    df = df.reset_index()
    if "index" in df.columns and "date" not in df.columns:
        df = df.rename(columns={"index": "date"})
    
    print("\n[6/6] Saving engineered features...")
    csv_path = PROCESSED_DIR / "engineered_features.csv"
    df.to_csv(csv_path, index=False)
    print(f"  ✅ Saved engineered features to {csv_path}")
    
    df.to_sql("engineered_features", conn, if_exists="replace", index=False)
    print(f"  ✅ Saved 'engineered_features' table to macro_warehouse.db")
    
    conn.close()
    
    # Print summary of narrative-challenging flags
    print("\n=== Narrative Challenge Summary (Latest Month) ===")
    latest_date = pd.to_datetime(df['date'].iloc[-1])
    print(f"Date: {latest_date.strftime('%Y-%m')}")
    
    if "first_time_buyer_crisis" in df.columns and pd.notna(df["first_time_buyer_crisis"].iloc[-1]):
        status = "🚨 BIFURCATED / CRISIS" if df["first_time_buyer_crisis"].iloc[-1] else "✅ Normal"
        print(f"  First-Time Buyers: {status} (Purchase/Refi Ratio Z={df['z_purchase_refi_ratio'].iloc[-1]:+.2f})")
    
    if "luxury_mix_flag" in df.columns and pd.notna(df["luxury_mix_flag"].iloc[-1]):
        status = "🚨 LUXURY MIX SHIFT" if df["luxury_mix_flag"].iloc[-1] else "✅ Normal"
        print(f"  Price Mix: {status} (divergence={df['price_mix_divergence'].iloc[-1]:+.2f}%)")
    
    if "affordability_crisis" in df.columns and pd.notna(df["affordability_crisis"].iloc[-1]):
        status = "🚨 CRISIS" if df["affordability_crisis"].iloc[-1] else "✅ Normal"
        print(f"  Affordability: {status} (stress={df['affordability_stress_index'].iloc[-1]:.2f})")
    
    if "underbuilding_flag" in df.columns and pd.notna(df["underbuilding_flag"].iloc[-1]):
        status = "🚨 UNDERBUILDING" if df["underbuilding_flag"].iloc[-1] else "✅ Normal"
        print(f"  Construction: {status} (per 1000={df['starts_per_1000'].iloc[-1]:.2f})")
    
    print("\n=== Feature Engineering Complete ===")

if __name__ == "__main__":
    engineer_features()
