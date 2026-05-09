# 🎯 Smart Attendance System

A full-stack AI-powered attendance system with **face recognition**, **QR code check-in**, **real-time dashboard**, and **monthly reports**.

---

## 📁 Project Structure

```
smart_attendance/
├── backend/                  # FastAPI Python backend
│   ├── app.py                # Main server entry point
│   ├── requirements.txt      # Python dependencies
│   ├── Dockerfile
│   ├── .env.example          # Copy to .env and fill in
│   ├── models/
│   │   └── database.py       # SQLAlchemy ORM models
│   ├── routes/
│   │   ├── auth.py           # Login / register / JWT
│   │   ├── attendance.py     # Check-in / check-out
│   │   ├── users.py          # User & face enrollment
│   │   └── reports.py        # Reports & CSV/Excel export
│   └── face_recognition/
│       └── engine.py         # Face encoding & identification
│
├── frontend/                 # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx           # Router + sidebar
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Dashboard.jsx
│   │   │   ├── FaceCheckin.jsx
│   │   │   ├── AttendancePage.jsx
│   │   │   ├── UsersPage.jsx
│   │   │   └── ReportsPage.jsx
│   │   └── index.css
│   ├── package.json
│   ├── vite.config.js
│   └── Dockerfile
│
├── database/
│   └── schema.sql            # DB schema + seed admin user
│
├── scripts/
│   └── realtime_kiosk.py    # Standalone Raspberry Pi kiosk
│
└── docker-compose.yml        # One-command deployment
```

---

## 🚀 Quick Start

### Option A — Docker (Recommended)

```bash
# 1. Clone / unzip the project
cd smart_attendance

# 2. Start everything
docker compose up --build

# Access:
# Frontend: http://localhost:3000
# API docs: http://localhost:8000/docs
```

---

### Option B — Manual Setup

#### Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your settings

# Run server
python app.py
# API available at http://localhost:8000
# Swagger docs at http://localhost:8000/docs
```

#### Frontend

```bash
cd frontend
npm install
npm run dev
# App available at http://localhost:3000
```

---

## 🔑 Default Admin Login

```
Email:    admin@company.com
Password: admin123
```

> ⚠️ **Change the password immediately** after first login via the API.

---

## 📷 Face Recognition Setup

### 1. Register a User (API)
```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@co.com","password":"pass123","employee_id":"EMP-001"}'
```

### 2. Enroll Face (Dashboard → Users → Enroll Face)
Upload a **clear, well-lit frontal photo** of the employee.

### 3. Check In
- **Web UI:** Go to `📷 Face Check-In`, start camera, click Capture
- **Kiosk:** `python scripts/realtime_kiosk.py --api http://localhost:8000`

---

## 🔲 QR Code Check-In

Each employee's QR code encodes their `employee_id`.

Generate a QR code:
```python
import qrcode
qr = qrcode.make("EMP-001")
qr.save("emp001_qr.png")
```

Scan triggers: `POST /api/attendance/qr-checkin/{employee_id}`

---

## 📊 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login → JWT token |
| GET  | `/api/auth/me` | Current user info |
| POST | `/api/attendance/face-checkin` | Mark via face photo |
| POST | `/api/attendance/qr-checkin/{id}` | Mark via QR/employee ID |
| POST | `/api/attendance/checkout/{user_id}` | Record check-out |
| GET  | `/api/attendance/today` | Today's records |
| GET  | `/api/reports/stats` | Dashboard stats |
| GET  | `/api/reports/summary?month=&year=` | Monthly summary |
| GET  | `/api/reports/export/csv?month=&year=` | Export CSV |
| GET  | `/api/reports/export/excel?month=&year=` | Export Excel |

Full interactive docs: **http://localhost:8000/docs**

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Backend API | FastAPI (Python) |
| Database | SQLite (dev) / PostgreSQL (prod) |
| ORM | SQLAlchemy |
| Auth | JWT (python-jose) + bcrypt |
| Face AI | face_recognition + OpenCV |
| Frontend | React + Vite |
| Cache/Queue | Redis + Celery |
| Container | Docker + Docker Compose |

---

## ⚙️ Configuration (.env)

```env
DATABASE_URL=sqlite:///./attendance.db
SECRET_KEY=your-secret-key-here
SHIFT_START=09:00
GRACE_MINUTES=15
SMTP_HOST=smtp.gmail.com
SMTP_USER=alerts@yourcompany.com
```

---

## 🔒 Security Notes

1. Change `SECRET_KEY` to a long random string in production
2. Change the default admin password
3. Use HTTPS in production (add SSL to Nginx config)
4. Set `allow_origins` in CORS to your actual domain

---

## 📱 Hardware Kiosk (Raspberry Pi)

```bash
# On Raspberry Pi
pip install face-recognition opencv-python requests
python scripts/realtime_kiosk.py --api http://YOUR_SERVER_IP:8000
```

Connect a USB webcam and the Pi will auto-detect and mark attendance.

---

## 📜 License

MIT License — free to use, modify, and distribute.
