#!/usr/bin/env python3
"""
Standalone Realtime Attendance Kiosk
-------------------------------------
Run this on a Raspberry Pi or any machine with a webcam.
It connects to the backend API to mark attendance in real time.

Usage:
    python realtime_kiosk.py --api http://localhost:8000
"""

import argparse
import sys
import requests
import face_recognition
import cv2
import numpy as np
import json
from datetime import datetime

def fetch_known_faces(api_url: str, token: str):
    """Download all enrolled face encodings from the backend."""
    res = requests.get(f"{api_url}/api/users/", headers={"Authorization": f"Bearer {token}"})
    users = res.json()
    known_encodings = []
    known_ids       = []
    known_names     = []
    for u in users:
        if u.get("face_enrolled"):
            # fetch encoding from backend (simplified - in prod, add dedicated endpoint)
            known_ids.append(u["id"])
            known_names.append(u["name"])
    return known_encodings, known_ids, known_names


def mark_attendance_api(api_url: str, frame_bytes: bytes):
    """Send frame to backend for face recognition and attendance marking."""
    files = {"photo": ("snapshot.jpg", frame_bytes, "image/jpeg")}
    try:
        res  = requests.post(f"{api_url}/api/attendance/face-checkin", files=files, timeout=5)
        data = res.json()
        return data.get("message", ""), data.get("status", "")
    except Exception as e:
        return f"Error: {e}", "error"


def run_kiosk(api_url: str):
    cap        = cv2.VideoCapture(0)
    marked_set = set()
    last_msg   = ""
    last_color = (255, 255, 255)

    print(f"🎥 Kiosk started — connecting to {api_url}")
    print("Press Q to quit.")

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        rgb    = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        boxes  = face_recognition.face_locations(rgb, model="hog")

        # Draw face boxes
        for (top, right, bottom, left) in boxes:
            cv2.rectangle(frame, (left, top), (right, bottom), (99, 102, 241), 2)

        # Every 30 frames, try to identify
        frame_num = int(cap.get(cv2.CAP_PROP_POS_FRAMES))
        if boxes and frame_num % 30 == 0:
            _, buf = cv2.imencode(".jpg", frame)
            msg, status = mark_attendance_api(api_url, buf.tobytes())
            last_msg   = f"{datetime.now().strftime('%H:%M:%S')} — {msg}"
            last_color = (0, 200, 100) if "present" in status or "marked" in msg.lower() else (0, 80, 220)
            print(last_msg)

        # Overlay message
        if last_msg:
            cv2.rectangle(frame, (0, frame.shape[0]-50), (frame.shape[1], frame.shape[0]), (30, 30, 30), -1)
            cv2.putText(frame, last_msg, (10, frame.shape[0]-15),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, last_color, 2)

        cv2.putText(frame, "Smart Attendance Kiosk", (10, 30),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)

        cv2.imshow("Smart Attendance Kiosk — Press Q to Quit", frame)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Smart Attendance Realtime Kiosk")
    parser.add_argument("--api", default="http://localhost:8000", help="Backend API URL")
    args = parser.parse_args()
    run_kiosk(args.api)
