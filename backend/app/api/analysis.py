"""
Analysis API endpoints for interactive macroeconomic exploration.
Provides: year comparison, time-series trends, metro analysis, and historical pattern matching.
"""
from fastapi import APIRouter, HTTPException, Query
import sqlite3
import pandas as pd
import numpy as np
from pathlib import Path
from typing import List, Optional

router = APIRouter(prefix="/api/analysis", tags=["analysis"])

DB_PATH = Path("data/macro_warehouse.db")

def get_db_connection():
    if not DB_PATH.exists():
        raise HTTPException(status_code=500, detail="Database not found. Run ingestion first.")
    return sqlite3.connect(DB_PATH)

def calculate_buying_power_index(income: float, mortgage_rate: float) -> float:
    """Calculate buying power: Real Income (in 1000s) / Mortgage Rate. Higher = better."""
    if mortgage_rate == 0:
        return 0
    return (income / 1000) / mortgage_rate

@router.get("/compare")
async def compare_years(
    years: str = Query(..., description="Comma-separated years to compare (e.g., '2015,2020,2026')"),
    metrics: str = Query(..., description="Comma-separated metrics (e.g., 'mortgage_rate,buying_power_index,unemployment_rate')")
):
    """
    Side-by-side comparison of macroeconomic metrics across multiple years.
    Returns structured data for snapshot analysis.
    """
    year_list = [int(y.strip()) for y in years.split(",")]
    metric_list = [m.strip() for m in metrics.split(",")]
    
    conn = get_db_connection()
    
    # Map metric names to database columns/tables
    metric_sources = {
        "mortgage_rate": ("housing_mortgage_30y", "value"),
        "unemployment_rate": ("labor_unemployment_rate", "value"),
        "months_supply": ("housing_months_supply", "value"),
        "real_income": ("real_median_household_income", "value"),
        "cpi": ("macro_cpi", "value"),
        "case_shiller": ("case_shiller_national", "value"),
        "census_median_price": ("census_median_sales_price", "value"),
        "starts_per_1000": ("housing_single_family_starts", "value"),
        "homeownership_25_34": ("homeownership_rate_25_to_34", "value"),
        "homeownership_65_plus": ("homeownership_rate_65_plus", "value"),
    }
    
    results = {}
    
    for year in year_list:
        year_data = {"year": year}
        
        for metric in metric_list:
            if metric not in metric_sources:
                year_data[metric] = None
                continue
            
            table, col = metric_sources[metric]
            try:
                query = f"""
                    SELECT AVG({col}) as avg_value
                    FROM {table}
                    WHERE strftime('%Y', date) = '{year}'
                """
                df = pd.read_sql_query(query, conn)
                if not df.empty and df["avg_value"].iloc[0] is not None:
                    year_data[metric] = round(float(df["avg_value"].iloc[0]), 2)
                else:
                    year_data[metric] = None
            except Exception:
                year_data[metric] = None
        
        # Calculate derived metrics
        if "real_income" in metric_list and "mortgage_rate" in metric_list:
            if year_data.get("real_income") and year_data.get("mortgage_rate"):
                year_data["buying_power_index"] = round(
                    calculate_buying_power_index(year_data["real_income"], year_data["mortgage_rate"]), 
                    2
                )
        
        if "homeownership_65_plus" in metric_list and "homeownership_25_34" in metric_list:
            if year_data.get("homeownership_65_plus") and year_data.get("homeownership_25_34"):
                year_data["age_ownership_gap"] = round(
                    year_data["homeownership_65_plus"] - year_data["homeownership_25_34"], 
                    1
                )
        
        results[year] = year_data
    
    conn.close()
    
    return {
        "comparison": results,
        "years": year_list,
        "metrics": metric_list
    }

@router.get("/trend")
async def get_trend_data(
    start_year: int = Query(..., description="Start year (e.g., 2010)"),
    end_year: int = Query(..., description="End year (e.g., 2026)"),
    metrics: str = Query(..., description="Comma-separated metrics")
):
    """
    Time-series data for charting trends over a date range.
    Returns monthly data points for each metric.
    """
    metric_list = [m.strip() for m in metrics.split(",")]
    
    conn = get_db_connection()
    
    metric_sources = {
        "mortgage_rate": ("housing_mortgage_30y", "value"),
        "unemployment_rate": ("labor_unemployment_rate", "value"),
        "months_supply": ("housing_months_supply", "value"),
        "real_income": ("real_median_household_income", "value"),
        "cpi": ("macro_cpi", "value"),
        "case_shiller": ("case_shiller_national", "value"),
        "census_median_price": ("census_median_sales_price", "value"),
    }
    
    trend_data = []
    
    # Get all months in range
    query = f"""
        SELECT DISTINCT strftime('%Y-%m', date) as month
        FROM housing_months_supply
        WHERE strftime('%Y', date) BETWEEN '{start_year}' AND '{end_year}'
        ORDER BY month
    """
    months_df = pd.read_sql_query(query, conn)
    
    for _, row in months_df.iterrows():
        month = row["month"]
        month_data = {"month": month}
        
        for metric in metric_list:
            if metric not in metric_sources:
                month_data[metric] = None
                continue
            
            table, col = metric_sources[metric]
            try:
                query = f"""
                    SELECT {col} as value
                    FROM {table}
                    WHERE strftime('%Y-%m', date) = '{month}'
                """
                df = pd.read_sql_query(query, conn)
                if not df.empty and df["value"].iloc[0] is not None:
                    month_data[metric] = round(float(df["value"].iloc[0]), 2)
                else:
                    month_data[metric] = None
            except Exception:
                month_data[metric] = None
        
        # Calculate buying power if both metrics available
        if month_data.get("real_income") and month_data.get("mortgage_rate"):
            month_data["buying_power_index"] = round(
                calculate_buying_power_index(month_data["real_income"], month_data["mortgage_rate"]),
                2
            )
        
        trend_data.append(month_data)
    
    conn.close()
    
    return {
        "trend": trend_data,
        "start_year": start_year,
        "end_year": end_year,
        "metrics": metric_list
    }

@router.get("/metro")
async def get_metro_comparison(
    metros: str = Query(..., description="Comma-separated metro areas (e.g., 'Denver,Austin,National')"),
    metrics: str = Query(..., description="Comma-separated metrics"),
    year: int = Query(..., description="Year to compare")
):
    """
    Metro-level comparison of macroeconomic metrics.
    Returns data for specified metros and year.
    """
    metro_list = [m.strip() for m in metros.split(",")]
    metric_list = [m.strip() for m in metrics.split(",")]
    
    conn = get_db_connection()
    
    # Check if metro tables exist
    cursor = conn.cursor()
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'metro_%'")
    metro_tables = [row[0] for row in cursor.fetchall()]
    
    if not metro_tables:
        conn.close()
        raise HTTPException(
            status_code=404, 
            detail="Metro data not yet ingested. Run fetch_metro.py first."
        )
    
    results = {}
    
    for metro in metro_list:
        metro_data = {"metro": metro, "year": year}
        
        for metric in metric_list:
            table_name = f"metro_{metro.lower().replace(' ', '_')}_{metric}"
            
            if table_name not in metro_tables:
                metro_data[metric] = None
                continue
            
            try:
                query = f"""
                    SELECT AVG(value) as avg_value
                    FROM {table_name}
                    WHERE strftime('%Y', date) = '{year}'
                """
                df = pd.read_sql_query(query, conn)
                if not df.empty and df["avg_value"].iloc[0] is not None:
                    metro_data[metric] = round(float(df["avg_value"].iloc[0]), 2)
                else:
                    metro_data[metric] = None
            except Exception:
                metro_data[metric] = None
        
        results[metro] = metro_data
    
    conn.close()
    
    return {
        "metro_comparison": results,
        "metros": metro_list,
        "metrics": metric_list,
        "year": year
    }

@router.get("/pattern-match")
async def find_historical_pattern(
    current_conditions: str = Query(..., description="Comma-separated metric:value pairs (e.g., 'mortgage_rate:7.2,unemployment_rate:4.1,buying_power_index:8.5')")
):
    """
    Find the last time macroeconomic conditions were similar to current.
    Uses multi-metric similarity matching to find historical analogs.
    """
    # Parse current conditions
    conditions = {}
    for pair in current_conditions.split(","):
        metric, value = pair.split(":")
        conditions[metric.strip()] = float(value.strip())
    
    conn = get_db_connection()
    
    # Get all historical years with complete data
    metric_sources = {
        "mortgage_rate": ("housing_mortgage_30y", "value"),
        "unemployment_rate": ("labor_unemployment_rate", "value"),
        "months_supply": ("housing_months_supply", "value"),
    }
    
    historical_data = {}
    
    for year in range(1990, 2027):
        year_data = {}
        
        for metric, (table, col) in metric_sources.items():
            try:
                query = f"""
                    SELECT AVG({col}) as avg_value
                    FROM {table}
                    WHERE strftime('%Y', date) = '{year}'
                """
                df = pd.read_sql_query(query, conn)
                if not df.empty and df["avg_value"].iloc[0] is not None:
                    year_data[metric] = float(df["avg_value"].iloc[0])
            except Exception:
                continue
        
        # Calculate buying power if we have the data
        if "mortgage_rate" in year_data:
            # Get real income for this year
            try:
                query = f"""
                    SELECT AVG(value) as avg_value
                    FROM real_median_household_income
                    WHERE strftime('%Y', date) = '{year}'
                """
                df = pd.read_sql_query(query, conn)
                if not df.empty and df["avg_value"].iloc[0] is not None:
                    income = float(df["avg_value"].iloc[0])
                    year_data["buying_power_index"] = calculate_buying_power_index(income, year_data["mortgage_rate"])
            except Exception:
                pass
        
        if len(year_data) >= 2:  # Need at least 2 metrics to compare
            historical_data[year] = year_data
    
    conn.close()
    
    # Find the most similar historical year
    best_match = None
    best_score = float("inf")
    
    for year, year_data in historical_data.items():
        score = 0
        count = 0
        
        for metric, current_value in conditions.items():
            if metric in year_data:
                historical_value = year_data[metric]
                # Calculate normalized difference (percentage difference)
                if historical_value != 0:
                    diff = abs(current_value - historical_value) / abs(historical_value)
                    score += diff
                    count += 1
        
        if count > 0:
            avg_score = score / count
            if avg_score < best_score:
                best_score = avg_score
                best_match = year
    
    return {
        "current_conditions": conditions,
        "best_match_year": best_match,
        "similarity_score": round(best_score, 3) if best_match else None,
        "interpretation": f"The last time conditions were similar was {best_match}" if best_match else "No strong historical match found"
    }
