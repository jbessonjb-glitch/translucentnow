import pandas as pd
import numpy as np
import sqlite3
import json
import os
from datetime import datetime, timedelta
from typing import Dict, List, Optional
from yahooquery import Ticker

DB_PATH = "cache/market_cache.db"


class MarketDataService:
    SECTOR_TICKERS = {
        "tech": {"tickers": ["XLK", "QQQ"], "name": "Technology"},
        "telecom": {"tickers": ["IYZ"], "name": "Telecom"},
        "nasdaq": {"tickers": ["QQQ", "SPY"], "name": "Nasdaq"},
        "economy": {"tickers": ["SPY", "DIA"], "name": "Economy"},
        "housing": {"fred_series": ["HOUST", "MORTGAGE30US", "CPIAUCSL"], "name": "Housing"},
        "world": {"tickers": ["EFA", "GC=F", "BZ=F"], "name": "World & Geopolitics"},
        "nfl": {"league": "nfl", "name": "NFL"},
        "nba": {"league": "nba", "name": "NBA"},
        "mlb": {"league": "mlb", "name": "MLB"},
    }

    SECTOR_STOCKS = {
        "tech": ["AAPL", "MSFT", "GOOGL", "NVDA", "META"],
        "telecom": ["T", "VZ", "TMUS"],
        "nasdaq": ["AAPL", "MSFT", "GOOGL", "AMZN", "NVDA"],
        "economy": ["XLE", "XLV", "XLF", "XLI"],
        "world": ["BZ=F", "GC=F", "EFA", "FXE", "XLE", "ITA"],
    }

    def __init__(self):
        os.makedirs("cache", exist_ok=True)
        self._init_db()

    def _init_db(self):
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute("CREATE TABLE IF NOT EXISTS market_cache (key TEXT PRIMARY KEY, data TEXT, cached_at TEXT)")
        conn.commit()
        conn.close()

    def _get_cache(self, key: str, max_age_hours: int = 4) -> Optional[Dict]:
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute("SELECT data, cached_at FROM market_cache WHERE key = ?", (key,))
        row = c.fetchone()
        conn.close()
        if row and datetime.now() - datetime.fromisoformat(row[1]) < timedelta(hours=max_age_hours):
            return json.loads(row[0])
        return None

    def _set_cache(self, key: str, data: Dict):
        conn = sqlite3.connect(DB_PATH)
        c = conn.cursor()
        c.execute("INSERT OR REPLACE INTO market_cache (key, data, cached_at) VALUES (?, ?, ?)",
                  (key, json.dumps(data), datetime.now().isoformat()))
        conn.commit()
        conn.close()

    def get_historical_data(self, sector: str) -> Dict:
        cache_key = "hist_{}".format(sector)
        cached = self._get_cache(cache_key, max_age_hours=24)
        if cached:
            return cached

        config = self.SECTOR_TICKERS.get(sector, {})
        result = {"sector": sector, "name": config.get("name", sector), "data_points": 0, "series": {}}

        if "tickers" in config:
            for ticker in config["tickers"]:
                try:
                    ticker_obj = Ticker(ticker)
                    df = ticker_obj.history(period="5y")
                    
                    # yahooquery returns a multi-index DataFrame or a string error message
                    if isinstance(df, pd.DataFrame) and not df.empty and 'close' in df.columns:
                        closes = df['close'].dropna().astype(float).tolist()
                        if len(closes) > 1:
                            result["series"][ticker] = {
                                "values": closes,
                                "data_points": len(closes),
                                "latest": float(closes[-1]),
                                "ytd_return": ((closes[-1] - closes[0]) / closes[0]) * 100
                            }
                            result["data_points"] += len(closes)
                except Exception as e:
                    print("Skipping {}: {}".format(ticker, e))

        elif "fred_series" in config:
            api_key = os.getenv("FRED_API_KEY", "")
            if api_key and api_key != "your_fred_key_here":
                try:
                    from fredapi import Fred
                    fred = Fred(api_key=api_key)
                    for series_id in config["fred_series"]:
                        try:
                            data = fred.get_series(series_id, observation_start="2019-01-01")
                            values = data.dropna().tolist()
                            result["series"][series_id] = {
                                "values": values,
                                "data_points": len(values),
                                "latest": float(values[-1]),
                                "trend": "up" if values[-1] > values[0] else "down"
                            }
                            result["data_points"] += len(values)
                        except Exception:
                            pass
                except Exception:
                    pass

        elif config.get("league") == "nfl":
            try:
                import nfl_data_py as nfl
                stats = nfl.import_seasonal_data(list(range(2021, 2025)))
                if isinstance(stats, pd.DataFrame) and not stats.empty:
                    team_col = 'team' if 'team' in stats.columns else ('team_name' if 'team_name' in stats.columns else None)
                    if team_col and 'wins' in stats.columns:
                        win_rates = stats.groupby(team_col)['wins'].mean().to_dict()
                        result["series"]["nfl_trends"] = {
                            "values": list(win_rates.values()),
                            "data_points": len(win_rates),
                            "latest": win_rates,
                            "avg_win_rate": float(np.mean(list(win_rates.values())))
                        }
                        result["data_points"] = len(stats)
            except Exception as e:
                print("NFL data error: {}".format(e))

        elif config.get("league") == "mlb":
            try:
                from pybaseball import standings
                data_list = standings(2024)
                if isinstance(data_list, list) and len(data_list) > 0:
                    data = pd.concat(data_list, ignore_index=True)
                    result["series"]["mlb_standings"] = {"data_points": len(data), "latest": "2024 Season", "trend": "up"}
                    result["data_points"] = len(data)
                elif isinstance(data_list, pd.DataFrame) and not data_list.empty:
                    result["series"]["mlb_standings"] = {"data_points": len(data_list), "latest": "2024 Season", "trend": "up"}
                    result["data_points"] = len(data_list)
            except Exception as e:
                print("MLB data error: {}".format(e))

        elif config.get("league") == "nba":
            try:
                from nba_api.stats.endpoints import leaguestandings
                data = leaguestandings.LeagueStandings().get_dict()
                if data and "resultSets" in data and len(data["resultSets"]) > 0:
                    result["series"]["nba_standings"] = {
                        "data_points": len(data["resultSets"][0]["rowSet"]),
                        "latest": "Current Season",
                        "trend": "up"
                    }
                    result["data_points"] = len(data["resultSets"][0]["rowSet"])
            except Exception:
                pass

        self._set_cache(cache_key, result)
        return result

    def get_individual_stocks(self, sector: str) -> Dict:
        cache_key = "stocks_{}".format(sector)
        cached = self._get_cache(cache_key, max_age_hours=4)
        if cached:
            return cached

        tickers = self.SECTOR_STOCKS.get(sector, [])
        result = {"sector": sector, "stocks": {}}

        for ticker in tickers:
            try:
                ticker_obj = Ticker(ticker)
                df = ticker_obj.history(period="1y")
                
                if isinstance(df, pd.DataFrame) and not df.empty and 'close' in df.columns:
                    closes = df['close'].dropna().astype(float).tolist()
                    if len(closes) > 1:
                        current = float(closes[-1])
                        ytd = ((closes[-1] - closes[0]) / closes[0]) * 100
                        result["stocks"][ticker] = {
                            "current": round(current, 2),
                            "ytd_return": round(ytd, 2),
                            "data_points": len(closes)
                        }
            except Exception as e:
                print("Skipping {}: {}".format(ticker, e))

        self._set_cache(cache_key, result)
        return result


market_data_service = MarketDataService()
