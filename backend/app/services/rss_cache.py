import sqlite3
import json
import os
from datetime import datetime, timedelta
from typing import List, Dict, Optional

RSS_CACHE_DB = "cache/rss_cache.db"

class RSSCache:
    def __init__(self):
        os.makedirs("cache", exist_ok=True)
        self._init_db()

    def _init_db(self):
        conn = sqlite3.connect(RSS_CACHE_DB)
        c = conn.cursor()
        c.execute("""
            CREATE TABLE IF NOT EXISTS rss_cache (
                category TEXT PRIMARY KEY,
                articles TEXT,
                cached_at TEXT
            )
        """)
        conn.commit()
        conn.close()

    def get_cached_articles(self, category: str, max_age_hours: int = 1) -> Optional[List[Dict]]:
        conn = sqlite3.connect(RSS_CACHE_DB)
        c = conn.cursor()
        c.execute("SELECT articles, cached_at FROM rss_cache WHERE category = ?", (category,))
        row = c.fetchone()
        conn.close()
        
        if row:
            cached_at = datetime.fromisoformat(row[1])
            if datetime.now() - cached_at < timedelta(hours=max_age_hours):
                return json.loads(row[0])
        return None

    def cache_articles(self, category: str, articles: List[Dict]):
        conn = sqlite3.connect(RSS_CACHE_DB)
        c = conn.cursor()
        c.execute(
            "INSERT OR REPLACE INTO rss_cache (category, articles, cached_at) VALUES (?, ?, ?)",
            (category, json.dumps(articles), datetime.now().isoformat())
        )
        conn.commit()
        conn.close()

rss_cache = RSSCache()