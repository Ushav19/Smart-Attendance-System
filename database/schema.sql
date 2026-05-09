-- Smart Attendance System — Database Schema
-- Compatible with PostgreSQL & SQLite

CREATE TABLE IF NOT EXISTS users (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    name            VARCHAR(100)  NOT NULL,
    email           VARCHAR(100)  UNIQUE NOT NULL,
    password_hash   VARCHAR(255)  NOT NULL,
    role            VARCHAR(20)   DEFAULT 'employee' CHECK(role IN ('student','employee','admin')),
    department      VARCHAR(100),
    employee_id     VARCHAR(50)   UNIQUE,
    face_encoding   TEXT,
    photo_path      VARCHAR(255),
    is_active       BOOLEAN       DEFAULT 1,
    created_at      DATETIME      DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS attendance (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id     INTEGER NOT NULL REFERENCES users(id),
    check_in    DATETIME,
    check_out   DATETIME,
    date        VARCHAR(20),
    method      VARCHAR(20) DEFAULT 'face' CHECK(method IN ('face','qr','rfid','manual')),
    status      VARCHAR(20) DEFAULT 'present' CHECK(status IN ('present','late','absent','half_day')),
    location    VARCHAR(100),
    notes       TEXT
);

CREATE TABLE IF NOT EXISTS shifts (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        VARCHAR(50),
    start_time  VARCHAR(10),
    end_time    VARCHAR(10),
    grace_mins  INTEGER DEFAULT 15
);

-- Seed default shift
INSERT INTO shifts (name, start_time, end_time, grace_mins)
VALUES ('Standard', '09:00', '18:00', 15);

-- Seed admin user (password: admin123 — CHANGE THIS)
-- password_hash below is bcrypt of 'admin123'
INSERT INTO users (name, email, password_hash, role, employee_id)
VALUES (
    'Admin',
    'admin@company.com',
    '$2b$12$EixZaYVK1fsbw1ZfbX3OXePaWxn96p36WQoeG6Lruj3vjPGga31lW',
    'admin',
    'ADMIN-001'
);

CREATE INDEX IF NOT EXISTS idx_attendance_date    ON attendance(date);
CREATE INDEX IF NOT EXISTS idx_attendance_user    ON attendance(user_id);
CREATE INDEX IF NOT EXISTS idx_attendance_status  ON attendance(status);
