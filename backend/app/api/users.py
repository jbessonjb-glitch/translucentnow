from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from pydantic import BaseModel
from typing import Optional

from app.core.database import get_db
from app.core.deps import get_current_user

router = APIRouter(prefix="/api/users", tags=["users"])

class ProfileUpdate(BaseModel):
    display_name: Optional[str] = None
    bio: Optional[str] = None
    settings: Optional[dict] = None

@router.get("/profile")
async def get_profile(current_user: dict = Depends(get_current_user), db: AsyncSession = Depends(get_db)):
    """Get the current user's profile."""
    result = await db.execute(
        text("SELECT display_name, bio, settings FROM users.profiles WHERE user_id = :id"),
        {"id": current_user["id"]}
    )
    profile = result.fetchone()
    
    if not profile:
        raise HTTPException(status_code=404, detail="Profile not found")
        
    return {
        "user_id": current_user["id"],
        "email": current_user["email"],
        "role": current_user["role"],
        "display_name": profile[0],
        "bio": profile[1],
        "settings": profile[2] or {}
    }

@router.patch("/profile")
async def update_profile(
    update_data: ProfileUpdate,
    current_user: dict = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    """Update the current user's profile."""
    # Build dynamic update query
    updates = []
    params = {"id": current_user["id"]}
    
    if update_data.display_name is not None:
        updates.append("display_name = :display_name")
        params["display_name"] = update_data.display_name
        
    if update_data.bio is not None:
        updates.append("bio = :bio")
        params["bio"] = update_data.bio
        
    if update_data.settings is not None:
        updates.append("settings = :settings::jsonb")
        params["settings"] = update_data.settings

    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    query = f"UPDATE users.profiles SET {', '.join(updates)} WHERE user_id = :id RETURNING display_name, bio, settings"
    
    result = await db.execute(text(query), params)
    updated_profile = result.fetchone()
    
    return {
        "message": "Profile updated successfully",
        "display_name": updated_profile[0],
        "bio": updated_profile[1],
        "settings": updated_profile[2]
    }