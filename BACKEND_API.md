# 🛰️ Smart Attendance System: Backend API Documentation

This document outlines the core RESTful and WebSocket endpoints of the Smart Attendance System.

---

## 🔐 Authentication Ecosystem

### POST `/api/login`
**Description**: Authenticates users and returns session metadata.
*   **Request Body**:
    ```json
    { "username": "admin", "password": "admin123" }
    ```
*   **Success Response** (200 OK):
    ```json
    { "message": "Login successful", "username": "admin", "role": "admin" }
    ```
*   **Error Response** (401 Unauthorized):
    ```json
    { "detail": "Invalid credentials" }
    ```

---

## 📊 Analytics & Reporting

### GET `/api/analytics/summary`
**Description**: Fetches real-time system health and neural insights for the dashboard HUD.
*   **Response Fields**:
    *   `attendance_trend`: STABLE / VOLATILE
    *   `risk_count`: Number of students below 75% attendance.
    *   `last_sync`: Timestamp of the last successful DB sync.

### GET `/api/analytics/export?format={format}`
**Description**: Generates and streams professional reports for institutional records.
*   **Parameters**: `format` (excel, pdf, csv)
*   **Response**: `StreamingResponse` (File Download)

### GET `/api/analytics/risk`
**Description**: Performs a predictive analysis on student attendance percentages.
*   **Returns**: List of students with `status_level` (SAFE / BORDERLINE / RISK).

---

## 🎥 Live Monitoring (WebSocket)

### WS `/api/stream`
**Description**: Bidirectional stream for real-time classroom face tracking.
*   **Inbound**: Base64 encoded video frames.
*   **Outbound**:
    ```json
    {
      "bboxes": [[x, y, w, h], ...],
      "names": ["John Doe", "Unknown"],
      "spoof_alerts": 0,
      "fps": 15.4
    }
    ```

---

## 👨‍🎓 Student Management

### GET `/api/students`
**Description**: Retrieves the complete student database.

### POST `/api/students`
**Description**: Registers a new student into the system.

### POST `/api/students/{id}/register-face`
**Description**: Captures and encodes a student's facial signature from a live stream.

---

## 📝 Attendance Logs

### GET `/api/attendance/list`
**Description**: Computes the current present and absent list for the classroom.

### GET `/api/attendance/stats`
**Description**: Aggregates total count for "Live Presence" vs "Absentees" and accuracy metrics.

---

## ⚙️ System Configuration

### GET `/api/departments`
**Description**: Fetch the list of university departments (CS, ECE, ME, etc.).

### GET `/api/periods`
**Description**: Fetch the current class periods (Period 1-8).

---
*Powered by FastAPI & Neural Inference Engines.*
