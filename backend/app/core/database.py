from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
from app.core.config import get_settings

settings = get_settings()

# Create async engine with connection pooling

def _normalize_async_db_url(raw_url: str) -> str:
    u = (raw_url or "").strip()
    for prefix in ("postgres://", "postgresql://", "postgresql+async://"):
        if u.startswith(prefix):
            u = "postgresql+asyncpg://" + u[len(prefix):]
            break
    return _adapt_query_for_asyncpg(u)

def _adapt_query_for_asyncpg(url: str) -> str:
    # asyncpg rejects libpq-only options: it calls sslmode "ssl" and has no channel_binding.
    if not url.startswith("postgresql+asyncpg://"):
        return url
    base, sep, query = url.partition("?")
    if not sep:
        return url
    params = []
    for param in query.split("&"):
        name, eq, value = param.partition("=")
        if name == "channel_binding":
            continue
        params.append(("ssl" if name == "sslmode" else name) + eq + value)
    return base + ("?" + "&".join(params) if params else "")

engine = create_async_engine(_normalize_async_db_url(settings.DATABASE_URL),
    echo=False,
    pool_size=10,
    max_overflow=20,
    pool_pre_ping=True  # Automatically reconnect if connection is lost
)

# Create async session factory
async_session = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False
)

# Base class for SQLAlchemy models
class Base(DeclarativeBase):
    pass

# Dependency function for FastAPI routes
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