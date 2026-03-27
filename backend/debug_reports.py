from app.database import SessionLocal
from app import models
from datetime import datetime
import traceback

try:
    db = SessionLocal()
    date_str = '2026-03-26'
    report_date = datetime.strptime(date_str, '%Y-%m-%d').date()
    start_of_day = datetime.combine(report_date, datetime.min.time())
    end_of_day = datetime.combine(report_date, datetime.max.time())
    query = db.query(models.AttendanceRecord).join(models.Student)
    query = query.filter(models.AttendanceRecord.timestamp.between(start_of_day, end_of_day))
    print(query.all())
    db.close()
except Exception as e:
    traceback.print_exc()
