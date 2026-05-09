from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from models.database import get_db, Attendance, User
from routes.auth import get_current_user
from collections import defaultdict
import pandas as pd
import io

router = APIRouter()


@router.get("/summary")
def monthly_summary(month: int = Query(...), year: int = Query(...),
                    db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_user)):
    """Returns per-user summary for a given month."""
    prefix  = f"{year}-{month:02d}"
    records = db.query(Attendance, User).join(User).filter(
        Attendance.date.startswith(prefix)
    ).all()

    summary = defaultdict(lambda: {"present": 0, "late": 0, "absent": 0, "half_day": 0})
    names   = {}
    depts   = {}

    for r in records:
        uid = r.Attendance.user_id
        summary[uid][r.Attendance.status] += 1
        names[uid] = r.User.name
        depts[uid] = r.User.department

    result = []
    for uid, counts in summary.items():
        result.append({
            "user_id":    uid,
            "name":       names[uid],
            "department": depts[uid],
            **counts,
            "total_days": sum(counts.values()),
        })
    return result


@router.get("/export/csv")
def export_csv(month: int = Query(...), year: int = Query(...),
               db: Session = Depends(get_db),
               current_user: User = Depends(get_current_user)):
    """Download monthly attendance as CSV."""
    prefix  = f"{year}-{month:02d}"
    records = db.query(Attendance, User).join(User).filter(
        Attendance.date.startswith(prefix)
    ).all()

    rows = [
        {
            "Date":        r.Attendance.date,
            "Employee ID": r.User.employee_id,
            "Name":        r.User.name,
            "Department":  r.User.department,
            "Check In":    r.Attendance.check_in,
            "Check Out":   r.Attendance.check_out,
            "Status":      r.Attendance.status,
            "Method":      r.Attendance.method,
        }
        for r in records
    ]

    df  = pd.DataFrame(rows)
    buf = io.StringIO()
    df.to_csv(buf, index=False)
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=attendance_{year}_{month:02d}.csv"}
    )


@router.get("/export/excel")
def export_excel(month: int = Query(...), year: int = Query(...),
                 db: Session = Depends(get_db),
                 current_user: User = Depends(get_current_user)):
    """Download monthly attendance as Excel (.xlsx)."""
    prefix  = f"{year}-{month:02d}"
    records = db.query(Attendance, User).join(User).filter(
        Attendance.date.startswith(prefix)
    ).all()

    rows = [
        {
            "Date":        r.Attendance.date,
            "Employee ID": r.User.employee_id,
            "Name":        r.User.name,
            "Department":  r.User.department,
            "Check In":    str(r.Attendance.check_in),
            "Check Out":   str(r.Attendance.check_out),
            "Status":      r.Attendance.status,
            "Method":      r.Attendance.method,
        }
        for r in records
    ]

    df  = pd.DataFrame(rows)
    buf = io.BytesIO()
    with pd.ExcelWriter(buf, engine="openpyxl") as writer:
        df.to_excel(writer, index=False, sheet_name="Attendance")
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=attendance_{year}_{month:02d}.xlsx"}
    )


@router.get("/stats")
def dashboard_stats(db: Session = Depends(get_db),
                    current_user: User = Depends(get_current_user)):
    """Quick stats for the admin dashboard."""
    from datetime import date
    today = str(date.today())

    total_users    = db.query(User).filter(User.is_active == True).count()
    present_today  = db.query(Attendance).filter(
        Attendance.date == today, Attendance.status.in_(["present", "late"])
    ).count()
    late_today     = db.query(Attendance).filter(
        Attendance.date == today, Attendance.status == "late"
    ).count()
    absent_today   = total_users - present_today

    return {
        "total_users":   total_users,
        "present_today": present_today,
        "late_today":    late_today,
        "absent_today":  absent_today,
        "date":          today,
    }
