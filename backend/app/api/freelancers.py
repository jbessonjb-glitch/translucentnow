from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional
import uuid

from app.core.database import get_db
from app.core.deps import get_current_user, require_role

router = APIRouter(prefix="/api/freelancers", tags=["freelancers"])

class GigCreate(BaseModel):
    title: str
    description: Optional[str] = None
    price: Optional[float] = None

class GigResponse(BaseModel):
    id: str
    title: str
    description: Optional[str]
    price: Optional[float]

@router.post("/gigs", response_model=GigResponse)
async def create_gig(
    gig: GigCreate,
    current_user: dict = Depends(require_role("freelancer", "admin")),
    db: AsyncSession = Depends(get_db)
):
    """Create a new gig listing."""
    gig_id = str(uuid.uuid4())
    
    await db.execute(
        text("""
            INSERT INTO freelancers.gigs (id, user_id, title, description, price)
            VALUES (:id, :user_id, :title, :description, :price)
        """),
        {
            "id": gig_id,
            "user_id": current_user["id"],
            "title": gig.title,
            "description": gig.description,
            "price": gig.price
        }
    )
    
    return GigResponse(id=gig_id, title=gig.title, description=gig.description, price=gig.price)

@router.get("/gigs")
async def list_gigs(
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """List all gigs (public endpoint)."""
    result = await db.execute(
        text("""
            SELECT id, title, description, price, created_at 
            FROM freelancers.gigs 
            ORDER BY created_at DESC
        """)
    )
    gigs = result.fetchall()
    
    return [
        {
            "id": str(row[0]),
            "title": row[1],
            "description": row[2],
            "price": row[3],
            "created_at": row[4].isoformat() if row[4] else None
        }
        for row in gigs
    ]

@router.get("/gigs/my-gigs")
async def list_my_gigs(
    current_user: dict = Depends(require_role("freelancer", "admin")),
    db: AsyncSession = Depends(get_db)
):
    """List gigs created by the current freelancer."""
    result = await db.execute(
        text("""
            SELECT id, title, description, price, created_at 
            FROM freelancers.gigs 
            WHERE user_id = :user_id
            ORDER BY created_at DESC
        """),
        {"user_id": current_user["id"]}
    )
    gigs = result.fetchall()
    
    return [
        {
            "id": str(row[0]),
            "title": row[1],
            "description": row[2],
            "price": row[3],
            "created_at": row[4].isoformat() if row[4] else None
        }
        for row in gigs
    ]