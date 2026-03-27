# 🛡️ Smart Attendance System

[![FastAPI](https://img.shields.io/badge/FastAPI-005571?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![OpenVINO](https://img.shields.io/badge/OpenVINO-0071C5?style=for-the-badge&logo=intel&logoColor=white)](https://www.intel.com/content/www/us/en/developer/tools/openvino-toolkit/overview.html)

**Smart Attendance System** is an industry-grade, AI-powered web application designed for automated classroom attendance. It leverages real-time facial recognition, anti-spoofing detection, and predictive analytics to provide a seamless and secure attendance experience.

---

## ✨ Key Features

- **🚀 Real-time Monitoring**: High-speed face detection and group recognition optimized for classroom benches.
- **🛡️ Anti-Spoofing System**: Advanced texture-variance analysis to prevent photo and video replay attacks.
- **📊 Analytics Dashboard**: Real-time "Live Presence" and "Current Absentees" tracking with shortage risk analysis.
- **📝 Automated Reports**: Comprehensive attendance logs (CSV/PDF) with advanced filtering by department, date, and period.
- **💎 Premium UI/UX**: Modern Glassmorphism aesthetic with responsive layouts and dark mode support.
- **⚡ AI Optimization**: Edge-ready inference using OpenCV and OpenVINO for sub-20ms latency.

---

## 🛠️ Technology Stack

### Backend (The AI Core)
- **Framework**: FastAPI (Asynchronous Python)
- **Database**: SQLite (SQLAlchemy ORM) - *Automatic Schema Initialization*
- **AI Pipeline**: 
  - Detection: Haar Cascades (optimized with CLAHE)
  - Recognition: Histogram Correlation & Chi-Square Distance Matching
  - Liveness: Texture-Variance & Spatial Scale Analysis
- **Analytics**: Pandas & NumPy

### Frontend (The Modern HUD)
- **Framework**: React 18 (Vite)
- **Styling**: Tailwind CSS (Glassmorphism design)
- **Icons**: Lucide React
- **Charts**: Recharts / Chart.js

---

## 📂 Project Structure

```text
smart-attendance-system/
├── backend/
│   ├── app/
│   │   ├── main.py        # FastAPI entrypoint & AI Logic
│   │   ├── models.py      # SQLAlchemy models (Fixed Relationships)
│   │   ├── schemas.py     # Pydantic validation
│   │   ├── crud.py        # Database operations
│   │   └── database.py    # SQLite configuration (Auto-init)
│   ├── requirements.txt   # Python dependencies (Pandas included)
├── frontend/
│   ├── src/
│   │   ├── components/    # Reusable UI (Sidebar, Header, HUD)
│   │   ├── pages/         # Dashboard, LiveMonitor, Students, Reports
│   │   └── index.css      # Core styles & Tailwind utilities
```

---

## 🚀 Getting Started

### 1. Backend Setup
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate  # Windows
# pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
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

1.  **Registration**: Navigate to the **Students** page and register each student in the database.
2.  **Face Enrollment**: Click **"Register Face"** for each student to capture their facial signature via webcam.
3.  **Live Scan**: Go to **Live Monitor** and start a **30s Scan Session**. The system will scan the entire classroom and match students sitting at their benches.
4.  **Real-time Verification**: Watch the **Dashboard** update instantly as students are verified (Live Presence vs. Absentees).
5.  **Generate Report**: Visit the **Reports** page, filter by today's date, and click **"Generate PDF"** for faculty records.

---

## 🧠 Advanced Implementation

### Temporal Voting Filter
The system uses a 5-frame majority vote to prevent identity flickering. A student is only marked present if they are recognized in >60% of recent detections.

### Schema Integrity
The system automatically initializes `attendance_v3.db` on startup to ensure all relations (ForeignKeys between Students and Records) are correctly mapped for accurate reporting.

---

## 🗺️ Roadmap
- [ ] Integration with PostgreSQL for cloud-scale deployments.
- [ ] Automated email/SMS alerts for attendance shortages.
- [ ] Sentiment analysis for classroom engagement tracking.

---

## 📄 License
Distributed under the MIT License. See `LICENSE` for more information.

