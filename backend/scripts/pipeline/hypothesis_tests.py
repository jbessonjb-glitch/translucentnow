"""
Statistical hypothesis testing using scipy.
Tests lead-lag correlations AND narrative-challenging relationships.
"""
import sys
import sqlite3
import pandas as pd
import numpy as np
from scipy import stats
from pathlib import Path

sys.path.append(str(Path(__file__).parent.parent.parent))
from scripts.pipeline.utils import DB_PATH, PROCESSED_DIR

def run_hypothesis_tests():
    print("=== Starting Hypothesis Testing (Lead-Lag + Narrative Challenge) ===")
    conn = sqlite3.connect(DB_PATH)
    
    print("\n[1/3] Loading engineered features with segmentation metrics...")
    df = pd.read_sql_query("SELECT * FROM engineered_features", conn)
    df["date"] = pd.to_datetime(df["date"])
    df = df.set_index("date").sort_index()
    
    # Drop rows with missing critical data
    df = df.dropna(subset=["z_months_supply", "z_unemployment_rate"])
    print(f"  ✅ Loaded {len(df)} months of clean, aligned data for testing.")

    print("\n[2/3] Running Lead-Lag Correlation Tests...")
    
    hypotheses = [
        # Traditional macro relationships
        ("Housing Supply vs Future Unemployment (3mo)", "z_months_supply", "z_unemployment_rate", 3),
        ("Housing Supply vs Future Unemployment (6mo)", "z_months_supply", "z_unemployment_rate", 6),
        ("Mortgage Rate vs Housing Supply (contemporaneous)", "mortgage_rate", "months_supply", 0),
        
        # Narrative-challenging relationships
        ("First-Time Buyer Share vs Future Price Growth (6mo)", "first_time_buyer_share", "months_supply", 6),
        ("Luxury-Price Spread vs Future Supply (3mo)", "price_tier_spread", "months_supply", 3),
        ("Affordability Ratio vs Future Unemployment (6mo)", "affordability_ratio", "z_unemployment_rate", 6),
        ("Underbuilding Flag vs Future Price Growth (12mo)", "starts_per_1000", "months_supply", 12),
    ]
    
    results = []
    
    for name, var_a, var_b, lag in hypotheses:
        if var_a not in df.columns or var_b not in df.columns:
            print(f"  ⚠️  Skipping '{name}': Missing column")
            continue
        
        lag_col = f"{var_a}_lag_{lag}"
        df[lag_col] = df[var_a].shift(lag)
        test_df = df[[lag_col, var_b]].dropna()
        
        if len(test_df) < 12:
            print(f"  ⚠️  Skipping '{name}': Insufficient data ({len(test_df)} rows)")
            continue
            
        corr, p_value = stats.pearsonr(test_df[lag_col], test_df[var_b])
        is_significant = p_value < 0.05
        
        if abs(corr) > 0.7: strength = "Strong"
        elif abs(corr) > 0.4: strength = "Moderate"
        else: strength = "Weak"
        
        direction = "Positive" if corr > 0 else "Negative"
        sig_flag = "✅ SIGNIFICANT" if is_significant else "❌ Not Significant"
        
        results.append({
            "hypothesis": name,
            "variable_a": f"{var_a} (lag {lag}mo)",
            "variable_b": var_b,
            "correlation": round(corr, 3),
            "p_value": round(p_value, 4),
            "strength": strength,
            "direction": direction,
            "is_significant": is_significant,
            "sample_size": len(test_df),
            "category": "Narrative Challenge" if "First-Time" in name or "Luxury" in name or "Affordability" in name or "Underbuilding" in name else "Traditional"
        })
        
        print(f"  • {name}:")
        print(f"      Corr: {corr:+.3f} ({strength} {direction}) | p-value: {p_value:.4f} {sig_flag} | n={len(test_df)}")

    print("\n[3/3] Saving Results...")
    
    if not results:
        print("  ⚠️  No valid test results to save.")
        conn.close()
        return
    
    results_df = pd.DataFrame(results)
    
    csv_path = PROCESSED_DIR / "hypothesis_test_results.csv"
    results_df.to_csv(csv_path, index=False)
    print(f"  ✅ Saved results to {csv_path}")
    
    results_df.to_sql("hypothesis_results", conn, if_exists="replace", index=False)
    print(f"  ✅ Saved 'hypothesis_results' table to macro_warehouse.db")
    
    conn.close()
    
    sig_count = results_df["is_significant"].sum()
    narrative_sig = results_df[(results_df["is_significant"]) & (results_df["category"] == "Narrative Challenge")].shape[0]
    
    print(f"\n=== Hypothesis Testing Complete ===")
    print(f"Total tests run: {len(results_df)}")
    print(f"Statistically significant (p < 0.05): {sig_count}")
    print(f"Narrative-challenging relationships found: {narrative_sig}")
    
    if narrative_sig > 0:
        print("\n🔥 NARRATIVE-CHALLENGING FINDINGS:")
        for _, row in results_df[(results_df["is_significant"]) & (results_df["category"] == "Narrative Challenge")].iterrows():
            print(f"  • {row['hypothesis']} (r={row['correlation']:+.3f}, p={row['p_value']:.4f})")

if __name__ == "__main__":
    run_hypothesis_tests()
