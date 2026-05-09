from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from datetime import datetime, date
from pydantic import BaseModel
from typing import Optional
from models.database import get_db, Attendance, User
from face_recognition.engine import encode_face_from_bytes, identify_face, load_known_faces
from routes.auth import get_current_user

router = APIRouter()

SHIFT_START = "09:00"   # configure per org
GRACE_MINS  = 15


def is_late(check_in: datetime) -> bool:
    threshold = datetime.strptime(
        f"{check_in.date()} {SHIFT_START}", "%Y-%m-%d %H:%M"
    )
    delta = (check_in - threshold).total_seconds() / 60
    return delta > GRACE_MINS


# ─── Schemas ───────────────────────────────────────────────────────────────────

class ManualMarkSchema(BaseModel):
    user_id:  int
    date:     str          # YYYY-MM-DD
    status:   str          # present | absent | late | half_day
    notes:    Optional[str] = ""


# ─── Routes ────────────────────────────────────────────────────────────────────

@router.post("/face-checkin")
async def face_checkin(photo: UploadFile = File(...), db: Session = Depends(get_db)):
    """Mark attendance via face recognition from an uploaded snapshot."""
    image_bytes = await photo.read()

    # Load all enrolled faces
    users           = db.query(User).filter(User.face_encoding != None, User.is_active == True).all()
    known_enc, ids  = load_known_faces(users)

    if not known_enc:
        raise HTTPException(400, "No enrolled faces found. Register users first.")

    user_id = identify_face(image_bytes, known_enc, ids)
    if not user_id:
        raise HTTPException(404, "Face not recognised")

    return _mark_present(db, user_id, method="face")


@router.post("/qr-checkin/{employee_id}")
def qr_checkin(employee_id: str, db: Session = Depends(get_db)):
    """Mark attendance via QR code scan (employee_id embedded in QR)."""
    user = db.query(User).filter(User.employee_id == employee_id, User.is_active == True).first()
    if not user:
        raise HTTPException(404, "Employee not found")
    return _mark_present(db, user.id, method="qr")


@router.post("/checkout/{user_id}")
def checkout(user_id: int, db: Session = Depends(get_db)):
    today = str(date.today())
    record = db.query(Attendance).filter(
        Attendance.user_id == user_id,
        Attendance.date    == today,
        Attendance.check_out == None
    ).first()
    if not record:
        raise HTTPException(404, "No open check-in found for today")
    record.check_out = datetime.utcnow()
    db.commit()
    return {"message": "Check-out recorded", "check_out": record.check_out}


@router.post("/manual")
def manual_mark(data: ManualMarkSchema, db: Session = Depends(get_db),
                current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(403, "Admins only")
    existing = db.query(Attendance).filter(
        Attendance.user_id == data.user_id, Attendance.date == data.date
    ).first()
    if existing:
        existing.status = data.status
        existing.notes  = data.notes
        existing.method = "manual"
    else:
        record = Attendance(
            user_id = data.user_id,
            date    = data.date,
            status  = data.status,
            method  = "manual",
            notes   = data.notes,
        )
        db.add(record)
    db.commit()
    return {"message": "Attendance updated"}


@router.get("/today")
def today_attendance(db: Session = Depends(get_db),
                     current_user: User = Depends(get_current_user)):
    today   = str(date.today())
    records = db.query(Attendance, User).join(User).filter(Attendance.date == today).all()
    return [
        {
            "user_id":    r.Attendance.user_id,
            "name":       r.User.name,
            "employee_id": r.User.employee_id,
            "department": r.User.department,
            "check_in":   r.Attendance.check_in,
            "check_out":  r.Attendance.check_out,
            "status":     r.Attendance.status,
            "method":     r.Attendance.method,
        }
        for r in records
    ]


@router.get("/history/{user_id}")
def user_history(user_id: int, month: int = None, year: int = None,
                 db: Session = Depends(get_db),
                 current_user: User = Depends(get_current_user)):
    query = db.query(Attendance).filter(Attendance.user_id == user_id)
    if month and year:
        prefix = f"{year}-{month:02d}"
        query  = query.filter(Attendance.date.startswith(prefix))
    return query.order_by(Attendance.date.desc()).all()


# ─── Internal helper ───────────────────────────────────────────────────────────

def _mark_present(db: Session, user_id: int, method: str) -> dict:
    today = str(date.today())
    now   = datetime.utcnow()

    # Prevent duplicate check-ins
    existing = db.query(Attendance).filter(
        Attendance.user_id == user_id, Attendance.date == today
    ).first()
    if existing:
        return {"message": "Already checked in today", "status": existing.status}

    status = "late" if is_late(now) else "present"
    record = Attendance(
        user_id  = user_id,
        check_in = now,
        date     = today,
        method   = method,
        status   = status,
    )
    db.add(record)
    db.commit()
    return {
        "message":   f"Attendance marked — {status}",
        "user_id":   user_id,
        "check_in":  now,
        "status":    status,
    }
