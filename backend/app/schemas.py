from pydantic import BaseModel
from typing import Optional

class StudentCreate(BaseModel):
    name: str
    roll_number: str
    department: Optional[str] = None
    year: Optional[int] = None
    email: Optional[str] = None
    phone: Optional[str] = None

class StudentResponse(StudentCreate):
    id: int
    image_path: Optional[str] = None
    embedding_status: str

    class Config:
        from_attributes = True

class AttendanceListResponse(BaseModel):
    present: list[StudentResponse]
    absent: list[StudentResponse]

class DepartmentBase(BaseModel):
    name: str

class DepartmentResponse(DepartmentBase):
    id: int
    class Config:
        from_attributes = True

class PeriodBase(BaseModel):
    name: str
    start_time: Optional[str] = None
    end_time: Optional[str] = None

class PeriodResponse(PeriodBase):
    id: int
    class Config:
        from_attributes = True


