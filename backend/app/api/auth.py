import os
import uuid
import datetime
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import text
from pydantic import BaseModel, EmailStr
from passlib.context import CryptContext
from jose import jwt

from app.core.database import get_db

router = APIRouter(prefix="/api/auth", tags=["auth"])

SECRET_KEY = os.getenv("JWT_SECRET", "super-secret-change-me-in-production-railway")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7
IS_PROD = os.getenv("ENVIRONMENT", "").lower() == "production" or bool(os.getenv("RAILWAY_ENVIRONMENT"))

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserRegister(BaseModel):
    email: EmailStr
    password: str
    role: str = "user"

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.datetime.utcnow() + datetime.timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def ensure_auth_tables(db: AsyncSession):
    await db.execute(text("CREATE SCHEMA IF NOT EXISTS auth"))
    await db.execute(text("""
        CREATE TABLE IF NOT EXISTS auth.users (
            id TEXT PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            hashed_password TEXT NOT NULL,
            created_at TIMESTAMPTZ DEFAULT NOW()
        )
    """))
    await db.execute(text("""
        CREATE TABLE IF NOT EXISTS public.profiles (
            user_id TEXT PRIMARY KEY,
            role TEXT DEFAULT 'user',
            display_name TEXT,
            bio TEXT,
            settings JSONB DEFAULT '{}'::jsonb
        )
    """))
    await db.commit()

@router.post("/register")
async def register(user_data: UserRegister, response: Response, db: AsyncSession = Depends(get_db)):
    await ensure_auth_tables(db)
    email_clean = user_data.email.strip().lower()
    if len(user_data.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters.")

    existing = await db.execute(text("SELECT id FROM auth.users WHERE LOWER(email) = :email"), {"email": email_clean})
    if existing.fetchone():
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user_id = str(uuid.uuid4())
    role = user_data.role if user_data.role in {"user", "journalist", "analyst"} else "user"
    hashed = pwd_context.hash(user_data.password)

    await db.execute(
        text("INSERT INTO auth.users (id, email, hashed_password) VALUES (:id, :email, :hp)"),
        {"id": user_id, "email": email_clean, "hp": hashed},
    )
    await db.execute(
        text("INSERT INTO public.profiles (user_id, role, display_name) VALUES (:uid, :role, :dn)"),
        {"uid": user_id, "role": role, "dn": email_clean.split("@")[0]},
    )
    await db.commit()

    access_token = create_access_token(data={"sub": user_id, "email": email_clean, "role": role})
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=IS_PROD,
        samesite="lax",
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )
    return {"message": "Account created", "role": role, "email": email_clean, "access_token": access_token}

@router.post("/login")
async def login(user_data: UserLogin, response: Response, db: AsyncSession = Depends(get_db)):
    await ensure_auth_tables(db)
    email_clean = user_data.email.strip().lower()
    query = text("""
        SELECT u.id, u.hashed_password, COALESCE(p.role, 'user') as role
        FROM auth.users u
        LEFT JOIN public.profiles p ON u.id::text = p.user_id::text
        WHERE LOWER(u.email) = :email
    """)
    result = await db.execute(query, {"email": email_clean})
    row = result.fetchone()

    if not row or not pwd_context.verify(user_data.password, row.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password")

    access_token = create_access_token(data={"sub": str(row.id), "email": email_clean, "role": row.role})
    response.set_cookie(
        key="access_token",
        value=access_token,
        httponly=True,
        secure=IS_PROD,
        samesite="lax",
        max_age=ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )
    return {"message": "Login successful", "role": row.role, "email": email_clean, "access_token": access_token}
