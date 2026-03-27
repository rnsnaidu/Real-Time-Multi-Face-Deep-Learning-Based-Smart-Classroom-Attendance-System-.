from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base
from datetime import datetime

class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    roll_number = Column(String, unique=True, index=True)
    department = Column(String) # Will keep as string but selectable from dropdown
    image_path = Column(String, nullable=True)
    embedding_status = Column(String, default="pending")  # pending, completed

    attendance_records = relationship("AttendanceRecord", back_populates="student")

class Department(Base):
    __tablename__ = "departments"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True, index=True)

class ClassPeriod(Base):
    __tablename__ = "periods"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, unique=True) # "Period 1", etc.
    start_time = Column(String, nullable=True) # HH:MM
    end_time = Column(String, nullable=True) # HH:MM

class AttendanceRecord(Base):
    __tablename__ = "attendance"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(Integer, ForeignKey("students.id"))  # ForeignKey mapped to students.id
    period_id = Column(Integer, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow)
    confidence = Column(Float)
    spoof_status = Column(String) # real, spoof

    student = relationship("Student", back_populates="attendance_records")

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    password_hash = Column(String)
    role = Column(String, default="admin")

