"""
Shared utilities for the macro data pipeline.
"""
import pandas as pd
import numpy as np
from pathlib import Path
from datetime import datetime

# Paths
BASE_DIR = Path(__file__).parent.parent.parent
DATA_DIR = BASE_DIR / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"
DB_PATH = DATA_DIR / "macro_warehouse.db"

# Ensure directories exist
RAW_DIR.mkdir(parents=True, exist_ok=True)
PROCESSED_DIR.mkdir(parents=True, exist_ok=True)

def calculate_zscore(series: pd.Series) -> pd.Series:
    """
    Calculate Z-score (standard deviations from mean).
    Returns NaN for constant series (std=0).
    """
    mean = series.mean()
    std = series.std()
    if std == 0 or pd.isna(std):
        return pd.Series(np.nan, index=series.index)
    return (series - mean) / std

def calculate_yoy_growth(series: pd.Series) -> pd.Series:
    """
    Calculate Year-over-Year percentage growth.
    Assumes monthly data (12 periods).
    """
    return series.pct_change(periods=12) * 100

def calculate_3y_cagr(series: pd.Series) -> pd.Series:
    """
    Calculate 3-Year Compound Annual Growth Rate.
    Assumes monthly data (36 periods).
    """
    return ((series / series.shift(36)) ** (1/3) - 1) * 100

def normalize_to_real_terms(nominal_series: pd.Series, cpi_series: pd.Series) -> pd.Series:
    """
    Convert nominal values to real (inflation-adjusted) terms.
    Uses CPI as deflator, base year = 100.
    """
    # Align indices
    aligned = pd.concat([nominal_series, cpi_series], axis=1).dropna()
    nominal = aligned.iloc[:, 0]
    cpi = aligned.iloc[:, 1]
    
    # Base year CPI (first available)
    base_cpi = cpi.iloc[0]
    
    # Real value = Nominal / (CPI / Base CPI)
    return nominal / (cpi / base_cpi)

def get_latest_date_from_db(table_name: str) -> str:
    """
    Get the most recent date from a database table.
    Returns None if table doesn't exist or is empty.
    """
    import sqlite3
    
    if not DB_PATH.exists():
        return None
    
    try:
        conn = sqlite3.connect(DB_PATH)
        query = f"SELECT MAX(date) FROM {table_name}"
        result = pd.read_sql_query(query, conn).iloc[0, 0]
        conn.close()
        return result
    except Exception:
        return None

def save_raw_file(df: pd.DataFrame, source: str, series_id: str, date_str: str = None):
    """
    Save a DataFrame to the raw directory with standardized naming.
    Format: {source}_{series_id}_{date}.csv
    """
    if date_str is None:
        date_str = datetime.now().strftime("%Y-%m-%d")
    
    filename = f"{source}_{series_id}_{date_str}.csv"
    filepath = RAW_DIR / filename
    df.to_csv(filepath, index=False)
    return filepath

print("✅ Pipeline utils loaded")
