import os
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from app.core.config import get_settings

settings = get_settings()

def _normalize_async_db_url(raw_url: str) -> str:
    u = (raw_url or os.getenv("DATABASE_URL") or "").strip()
    if u.startswith("postgres://"):
        return "postgresql+asyncpg://" + u[len("postgres://"):]
    if u.startswith("postgresql://"):
        return "postgresql+asyncpg://" + u[len("postgresql://"):]
    if u.startswith("postgresql+async://"):
        return "postgresql+asyncpg://" + u[len("postgresql+async://"):]
    if not u:
        return "sqlite+aiosqlite:///./translucent_fallback.db"
    return u

_DB_URL = _normalize_async_db_url(getattr(settings, "DATABASE_URL", ""))
_ENGINE_KW = (
    {"echo": False, "pool_size": 10, "max_overflow": 20, "pool_pre_ping": True}
    if _DB_URL.startswith("postgresql")
    else {"echo": False}
)

engine = create_async_engine(_DB_URL, **_ENGINE_KW)

async_session = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False
)

class Base(DeclarativeBase):
    pass

async def get_db() -> AsyncSession:
    async with async_session() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
