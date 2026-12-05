
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL")

if DATABASE_URL:
    DATABASE_URL = DATABASE_URL.replace(
        "postgres://", "postgresql+psycopg://", 1
    ).replace(
        "postgresql://", "postgresql+psycopg://", 1
    )

    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True
    )
else:
    # Lokal sinov uchun vaqtinchalik SQLite
    engine = create_engine(
        "sqlite:///./gabx_chat.db",
        connect_args={"check_same_thread": False}
    )

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
