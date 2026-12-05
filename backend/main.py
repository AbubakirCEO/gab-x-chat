
import secrets
import string

from fastapi import FastAPI, Depends, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, EmailStr
from sqlalchemy.orm import Session
from sqlalchemy import or_

from database import Base, engine, get_db
from models import User
from security import (
    hash_password,
    verify_password,
    create_access_token,
    verify_access_token
)

Base.metadata.create_all(bind=engine)

app = FastAPI(title="GAB-X CHAT API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RegisterRequest(BaseModel):
    username: str = Field(min_length=3, max_length=30)
    email: EmailStr
    password: str = Field(min_length=12, max_length=128)
    full_name: str = Field(min_length=2, max_length=100)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


def generate_gabx_id(db: Session):
    while True:
        number = "".join(
            secrets.choice(string.digits) for _ in range(6)
        )
        gabx_id = f"GABX-{number}"

        if not db.query(User).filter(
            User.gabx_id == gabx_id
        ).first():
            return gabx_id


@app.get("/")
def home():
    return {
        "app": "GAB-X CHAT",
        "status": "online",
        "version": "2.0.0"
    }


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/api/auth/register")
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    username = data.username.lower().strip()

    if not username.replace("_", "").isalnum():
        raise HTTPException(400, "Username noto‘g‘ri")

    existing = db.query(User).filter(
        or_(
            User.email == data.email.lower(),
            User.username == username
        )
    ).first()

    if existing:
        raise HTTPException(409, "Email yoki username band")

    user = User(
        gabx_id=generate_gabx_id(db),
        username=username,
        email=data.email.lower(),
        password_hash=hash_password(data.password),
        full_name=data.full_name.strip()
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user.id)

    return {
        "message": "Account created",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "gabx_id": user.gabx_id,
            "username": user.username,
            "full_name": user.full_name
        }
    }


@app.post("/api/auth/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(
        User.email == data.email.lower()
    ).first()

    if (
        not user
        or not user.password_hash
        or not verify_password(data.password, user.password_hash)
    ):
        raise HTTPException(401, "Email yoki parol noto‘g‘ri")

    if not user.is_active:
        raise HTTPException(403, "Account faol emas")

    return {
        "access_token": create_access_token(user.id),
        "token_type": "bearer"
    }


@app.get("/api/me")
def my_profile(token: str, db: Session = Depends(get_db)):
    user_id = verify_access_token(token)

    if user_id is None:
        raise HTTPException(401, "Token noto‘g‘ri yoki muddati tugagan")

    user = db.query(User).filter(User.id == user_id).first()

    if not user or not user.is_active:
        raise HTTPException(401, "Account topilmadi")

    return {
        "gabx_id": user.gabx_id,
        "username": user.username,
        "full_name": user.full_name,
        "role": user.role,
        "premium_until": user.premium_until
    }
