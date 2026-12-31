from contextlib import asynccontextmanager
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.api import auth
from app.api import policy_auditor

# 1. Import all routers (removed duplicate weather import)
from app.api import (
    assistant,
    admin,
    analysis,
    analyze,
    news,
    auth,
    content,
    finance,
    freelancers,
    geo,
    hypothesis,
    journalists,
    sports,
    upload,
    users,
    weather)

# 2. Import services
from app.services.websocket_service import manager
from app.workers.rss_worker import start_rss_scheduler, stop_rss_scheduler


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown events."""
    print("🚀 Starting Nexus API...")
    start_rss_scheduler()
    yield
    print("🛑 Shutting down Nexus API...")
    stop_rss_scheduler()


# 3. Create the FastAPI app FIRST
app = FastAPI(
    title="Nexus - Objective Intelligence Platform",
    description="AI-augmented news aggregation, Translucent Now Explorer, and hypothetical analysis",
    version="1.0.0",
    lifespan=lifespan)

# Mount static files for charts and uploads
app.mount("/static", StaticFiles(directory="static"), name="static")

# 4. Add middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
        "https://translucentnow.com",
        "https://translucentnow.com",
        "translucentnow-production-5c000af0.up.railway.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"])


# 5. Include all routers AFTER 'app' is defined
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(freelancers.router)
app.include_router(journalists.router)
app.include_router(content.router)
app.include_router(admin.router)
app.include_router(upload.router)
app.include_router(geo.router)
app.include_router(weather.router)
app.include_router(analyze.router)
app.include_router(news.router)
app.include_router(hypothesis.router)
app.include_router(assistant.router)
app.include_router(finance.router)
app.include_router(analysis.router)
app.include_router(sports.router)
app.include_router(auth.router)
app.include_router(policy_auditor.router)

# 6. Health check endpoint
@app.get("/health")
async def health():
    return {"status": "ok", "message": "Nexus API is running"}


# 7. WebSocket endpoint
@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            data = await websocket.receive_text()
            await websocket.send_text(f"Message received: {data}")
    except WebSocketDisconnect:
        manager.disconnect(websocket)

@app.on_event("startup")
async def _prewarm_caches():
    import asyncio
    async def _warm():
        await asyncio.sleep(1)
        try:
            from app.services.rss_service import get_news_feed
            await get_news_feed()
        except Exception:
            pass
        try:
            from app.api.finance import get_concept_trees
            await get_concept_trees(rate_shock_bps=25, retailer_passthrough=0.60)
        except Exception:
            pass
    asyncio.create_task(_warm())

from fastapi.responses import RedirectResponse as _RedirectResponse

@app.get("/", include_in_schema=False)
async def _root_redirect():
    return _RedirectResponse(url="https://translucentnow.com", status_code=302)
