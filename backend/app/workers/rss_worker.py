from apscheduler.schedulers.asyncio import AsyncIOScheduler
from app.services.rss_service import rss_service
from app.services.websocket_service import manager
from app.core.config import get_settings
import asyncio

settings = get_settings()
scheduler = AsyncIOScheduler()

async def poll_rss_feeds():
    """Background task to poll RSS feeds and broadcast new articles."""
    print("📡 Polling RSS feeds...")
    
    try:
        # Fetch from RSS feeds
        articles = await rss_service["fetch_all_feeds"]()
        
        # Fetch from Guardian API if key is available
        if settings.GUARDIAN_API_KEY and settings.GUARDIAN_API_KEY != "your-guardian-key-here":
            guardian_articles = await rss_service.fetch_guardian_api(settings.GUARDIAN_API_KEY)
            articles.extend(guardian_articles)
        
        print(f"📰 Found {len(articles)} articles")
        
        # Broadcast to connected WebSocket clients
        if articles:
            await manager.broadcast({
                "type": "rss_update",
                "data": {
                    "article_count": len(articles),
                    "latest_articles": articles[:5]  # Send top 5
                }
            })
            
    except Exception as e:
        print(f"Error in RSS polling: {e}")

def start_rss_scheduler():
    """Start the background RSS polling scheduler."""
    # Poll every 5 minutes
    scheduler.add_job(poll_rss_feeds, 'interval', minutes=5, id='rss_polling')
    scheduler.start()
    print("✅ RSS scheduler started (polling every 5 minutes)")

def stop_rss_scheduler():
    """Stop the background scheduler."""
    scheduler.shutdown()
    print("🛑 RSS scheduler stopped")