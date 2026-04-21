# 🏫 Smart Attendance System: Neural Enterprise Edition

[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

**Smart Attendance System** is an industry-grade, AI-powered web application designed for automated classroom attendance. It leverages real-time facial recognition, anti-spoofing detection, and predictive analytics to provide a seamless and secure attendance experience.

---

## 🚀 Key Features

### 🔐 Secure Authentication Gateway
*   **Sign-In Gateway**: All dashboard and analytics pages are protected by a secure login.
*   **Cryptographic Security**: Integrated `PBKDF2-SHA256` password hashing via `passlib[bcrypt]`.
*   **Default Admin Credentials**:
    *   **Username**: `admin`
    *   **Password**: `admin123`
*   **Modern Branding**: Premium Glassmorphism-styled login interface with a custom neural-theme banner.

### 📊 Neural HUD & Dashboard
*   **Live Attendance HUD**: Real-time rendering of face bounding boxes (Green/Red for verified/spoof).
*   **Predictive Analytics**: Automated student risk assessment (calculating attendance % trends).
*   **Real-time Insights**: HUD provides live metrics on "Institutional Average" and student risk counts.
*   **Situational Awareness**: Dashboard HUD updates every 3 seconds to reflect the current classroom state.

### 📋 Professional Export Pipeline
*   **Enterprise PDF Reports**: High-resolution, branded PDFs with color-coded risk levels and institutional headers.
*   **Automated Excel Sheets**: Intelligent data exports with automated column adjustments and summary calculation rows.
*   **Filtered Data Extraction**: Export records as CSV with precision filtering by Date, Department, and Period.

---

## 🛠️ Technology Stack

### Backend (The AI Core)
*   **Framework**: FastAPI (Asynchronous Python)
*   **Database**: SQLite (SQLAlchemy ORM)
*   **AI Pipeline**: 
    *   Detection: OpenCV Optimized Cascades
    *   Recognition: Global Histogram correlation & Chi-Square Matching
*   **Export Engines**: FPDF2 (PDF) & Openpyxl (Excel)

### Frontend (The Modern HUD)
*   **Framework**: React 18 (Vite)
*   **Styling**: Tailwind CSS (Lucid Glassmorphism design)
*   **Icons**: Lucide React
*   **State**: React Hooks & LocalStorage Persistence

---

## 📂 Project Structure

```text
smart-attendance-system/
├── backend/
│   ├── app/                # Core Logic
│   │   ├── main.py         # API & Event Handlers
│   │   ├── models.py       # DB Schema (Students, Users, Attendance)
│   │   ├── database.py     # Session Management
│   │   └── crud.py         # Data Operations
│   ├── attendance_v2.db    # SQLite Persistent Storage
│   └── requirements.txt    # Production Dependencies
└── frontend/
    ├── src/
    │   ├── pages/          # Dashboard, Login, Reports, etc.
    │   ├── components/     # UI Building Blocks (Sidebar, Header)
    │   └── App.tsx         # Routing & Auth State Gateway
    └── public/             # Static Assets (Login Banner)
```

---3

## 🚀 Getting Started

### 1. Backend Setup
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate  # Windows
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Visit `http://localhost:5173` to view the dashboard.

---

## 📋 Standard Faculty Workflow

1.  **Login**: Use the default admin credentials (`admin / admin123`) to enter the portal.
2.  **Registration**: Navigate to **Students** to register each student.
3.  **Face Enrollment**: Click **"Register Face"** to enroll facial signatures.
4.  **Live Scan**: Use **Live Monitor** to identify students sitting at their benches.
5.  **Audit & Export**: Go to **Reports** to generate official PDF/Excel documents for institutional records.

---

## 🗺️ Roadmap
- [ ] Integration with PostgreSQL/Cloud SQL for distributed deployments.
- [ ] Automated SMS/Telegram alerts for attendance risk zones.
- [ ] Cross-camera correlation for multi-view classroom monitoring.

---

## 📄 License
Distributed under the MIT License.

---
*Developed with focus on AI accuracy and Industrial UI/UX parity.*
