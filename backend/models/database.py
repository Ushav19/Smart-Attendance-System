from sqlalchemy import create_engine, Column, Integer, String, DateTime, Enum, Text, ForeignKey, Boolean
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship
from datetime import datetime
import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./attendance.db")

engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


# ─── Models ────────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id             = Column(Integer, primary_key=True, index=True)
    name           = Column(String(100), nullable=False)
    email          = Column(String(100), unique=True, nullable=False)
    password_hash  = Column(String(255), nullable=False)
    role           = Column(Enum("student", "employee", "admin"), default="employee")
    department     = Column(String(100))
    employee_id    = Column(String(50), unique=True)
    face_encoding  = Column(Text)          # JSON blob of face encodings
    photo_path     = Column(String(255))
    is_active      = Column(Boolean, default=True)
    created_at     = Column(DateTime, default=datetime.utcnow)

    attendance     = relationship("Attendance", back_populates="user")


class Attendance(Base):
    __tablename__ = "attendance"

    id         = Column(Integer, primary_key=True, index=True)
    user_id    = Column(Integer, ForeignKey("users.id"), nullable=False)
    check_in   = Column(DateTime)
    check_out  = Column(DateTime)
    date       = Column(String(20))        # YYYY-MM-DD for easy filtering
    method     = Column(Enum("face", "qr", "rfid", "manual"), default="face")
    status     = Column(Enum("present", "late", "absent", "half_day"), default="present")
    location   = Column(String(100))
    notes      = Column(Text)

    user       = relationship("User", back_populates="attendance")


class Shift(Base):
    __tablename__ = "shifts"

    id          = Column(Integer, primary_key=True, index=True)
    name        = Column(String(50))      # e.g., "Morning", "Night"
    start_time  = Column(String(10))      # "09:00"
    end_time    = Column(String(10))      # "18:00"
    grace_mins  = Column(Integer, default=15)


# ─── DB Init ───────────────────────────────────────────────────────────────────

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables created.")
