"""
Face Recognition Engine
-----------------------
Handles face encoding, storage, and real-time recognition.
"""

import face_recognition
import cv2
import numpy as np
import pickle
import os
import json
from datetime import datetime

ENCODINGS_FILE = "face_data/encodings.pkl"
DATASET_DIR    = "face_data/dataset"
os.makedirs("face_data/dataset", exist_ok=True)


# ─── Encode a single image ─────────────────────────────────────────────────────

def encode_face(image_path: str) -> list | None:
    """Return face encoding list from an image file, or None if no face found."""
    image = face_recognition.load_image_file(image_path)
    encodings = face_recognition.face_encodings(image)
    if not encodings:
        return None
    return encodings[0].tolist()   # store as plain list (JSON-serializable)


def encode_face_from_bytes(image_bytes: bytes) -> list | None:
    """Return face encoding from raw image bytes (e.g., uploaded file)."""
    nparr  = np.frombuffer(image_bytes, np.uint8)
    image  = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    rgb    = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
    encodings = face_recognition.face_encodings(rgb)
    if not encodings:
        return None
    return encodings[0].tolist()


# ─── Load all known encodings from DB rows ─────────────────────────────────────

def load_known_faces(users: list) -> tuple[list, list]:
    """
    users: list of User ORM objects that have face_encoding set.
    Returns (known_encodings, known_ids).
    """
    known_encodings = []
    known_ids       = []
    for user in users:
        if user.face_encoding:
            enc = np.array(json.loads(user.face_encoding))
            known_encodings.append(enc)
            known_ids.append(user.id)
    return known_encodings, known_ids


# ─── Identify a face from a frame ──────────────────────────────────────────────

def identify_face(frame_bytes: bytes, known_encodings: list, known_ids: list,
                  tolerance: float = 0.50) -> int | None:
    """
    Returns the matched user_id, or None if no match.
    frame_bytes: raw JPEG/PNG bytes from webcam snapshot.
    """
    nparr  = np.frombuffer(frame_bytes, np.uint8)
    frame  = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    rgb    = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)

    boxes     = face_recognition.face_locations(rgb, model="hog")
    encodings = face_recognition.face_encodings(rgb, boxes)

    for encoding in encodings:
        matches   = face_recognition.compare_faces(known_encodings, encoding, tolerance=tolerance)
        distances = face_recognition.face_distance(known_encodings, encoding)

        if True in matches:
            best_idx = int(np.argmin(distances))
            if matches[best_idx]:
                return known_ids[best_idx]

    return None


# ─── Real-time webcam loop (standalone / Raspberry Pi) ─────────────────────────

def run_realtime_attendance(mark_fn, known_encodings, known_ids):
    """
    Opens webcam, recognises faces, and calls mark_fn(user_id) when matched.
    mark_fn: callable(user_id: int) → None  (your DB marking function)
    Press 'q' to quit.
    """
    cap        = cv2.VideoCapture(0)
    marked_ids = set()   # avoid duplicate marking in same session

    print("🎥 Webcam started — press 'q' to quit.")
    while True:
        ret, frame = cap.read()
        if not ret:
            break

        rgb       = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        boxes     = face_recognition.face_locations(rgb, model="hog")
        encodings = face_recognition.face_encodings(rgb, boxes)

        for (box, encoding) in zip(boxes, encodings):
            matches   = face_recognition.compare_faces(known_encodings, encoding, tolerance=0.50)
            distances = face_recognition.face_distance(known_encodings, encoding)

            label = "Unknown"
            color = (0, 0, 255)

            if True in matches:
                best_idx = int(np.argmin(distances))
                if matches[best_idx]:
                    uid   = known_ids[best_idx]
                    label = f"ID:{uid} ✓"
                    color = (0, 255, 0)
                    if uid not in marked_ids:
                        mark_fn(uid)
                        marked_ids.add(uid)
                        print(f"[{datetime.now().strftime('%H:%M:%S')}] Marked user {uid}")

            top, right, bottom, left = box
            cv2.rectangle(frame, (left, top), (right, bottom), color, 2)
            cv2.putText(frame, label, (left, top - 10),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.7, color, 2)

        cv2.imshow("Smart Attendance — Press Q to Quit", frame)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()
