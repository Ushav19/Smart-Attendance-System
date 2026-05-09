from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from models.database import get_db, User
from face_recognition.engine import encode_face_from_bytes
from routes.auth import get_current_user
import json, os, shutil

router = APIRouter()
PHOTO_DIR = "face_data/photos"
os.makedirs(PHOTO_DIR, exist_ok=True)


@router.get("/")
def list_users(db: Session = Depends(get_db),
               current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(403, "Admins only")
    users = db.query(User).filter(User.is_active == True).all()
    return [
        {
            "id":          u.id,
            "name":        u.name,
            "email":       u.email,
            "role":        u.role,
            "department":  u.department,
            "employee_id": u.employee_id,
            "face_enrolled": u.face_encoding is not None,
        }
        for u in users
    ]


@router.post("/{user_id}/enroll-face")
async def enroll_face(user_id: int, photo: UploadFile = File(...),
                      db: Session = Depends(get_db),
                      current_user: User = Depends(get_current_user)):
    """Upload a clear photo of the user's face to enroll them."""
    if current_user.role != "admin" and current_user.id != user_id:
        raise HTTPException(403, "Not authorised")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")

    image_bytes = await photo.read()
    encoding    = encode_face_from_bytes(image_bytes)
    if encoding is None:
        raise HTTPException(400, "No face detected in the photo. Use a clear frontal image.")

    # Save photo
    photo_path = os.path.join(PHOTO_DIR, f"{user_id}.jpg")
    with open(photo_path, "wb") as f:
        f.write(image_bytes)

    user.face_encoding = json.dumps(encoding)
    user.photo_path    = photo_path
    db.commit()
    return {"message": f"Face enrolled for {user.name}"}


@router.delete("/{user_id}")
def deactivate_user(user_id: int, db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(403, "Admins only")
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(404, "User not found")
    user.is_active = False
    db.commit()
    return {"message": f"User {user.name} deactivated"}
