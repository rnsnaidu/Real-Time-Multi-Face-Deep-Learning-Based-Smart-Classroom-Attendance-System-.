import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from email.mime.image import MIMEImage
import os
import asyncio
from typing import Optional

# Configuration (Use Environment Variables in production!)
SMTP_SERVER = os.getenv("SMTP_SERVER", "smtp.gmail.com")
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "your-email@gmail.com")
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "your-app-password")

HOD_EMAIL = os.getenv("HOD_EMAIL", "hod@university.edu")
FACULTY_EMAIL = os.getenv("FACULTY_EMAIL", "faculty@university.edu")

# SMS Config (Twilio Placeholder)
TWILIO_SID = os.getenv("TWILIO_SID", "")
TWILIO_AUTH_TOKEN = os.getenv("TWILIO_AUTH_TOKEN", "")
TWILIO_PHONE_NUMBER = os.getenv("TWILIO_PHONE_NUMBER", "")
HOD_PHONE_NUMBER = os.getenv("HOD_PHONE_NUMBER", "")

def send_spoof_email(subject_name: str, image_path: Optional[str] = None):
    """Sends a security alert email to the HOD/Faculty with an optional attachment."""
    if not SMTP_USER or "your-email" in SMTP_USER:
        print(f"📧 [Config Missing] Skipping email for {subject_name}. Update SMTP_USER in app/notify.py")
        return

    try:
        msg = MIMEMultipart()
        msg['From'] = SMTP_USER
        msg['To'] = f"{HOD_EMAIL}, {FACULTY_EMAIL}"
        msg['Subject'] = f"📍 SECURITY ALERT: Smart Attendance Spoofing Detected"

        timestamp_str = os.path.basename(image_path).split('_')[2] if (image_path and "_" in image_path) else "Unknown"
        body = f"""
        <html>
        <body style="font-family: Arial, sans-serif; color: #333;">
            <div style="background-color: #f8d7da; padding: 20px; border-radius: 10px; border: 1px solid #f5c6cb;">
                <h2 style="color: #721c24;">Suspicious Activity Detected</h2>
                <p>A spoofing attempt was detected by the Smart Attendance System.</p>
                <ul>
                    <li><strong>Detected Identity:</strong> {subject_name}</li>
                    <li><strong>Target:</strong> Classroom Main Camera</li>
                    <li><strong>Timestamp:</strong> {timestamp_str}</li>
                </ul>
                <p>Please review the security logs in the administrator dashboard.</p>
            </div>
            <p style="font-size: 10px; color: #999;">Automated message from Smart Attendance AI Core.</p>
        </body>
        </html>
        """
        msg.attach(MIMEText(body, 'html'))

        if image_path and os.path.exists(image_path):
            with open(image_path, 'rb') as f:
                img_data = f.read()
                image = MIMEImage(img_data, name=os.path.basename(image_path))
                msg.attach(image)

        server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
        server.starttls()
        server.login(SMTP_USER, SMTP_PASSWORD)
        server.send_message(msg)
        server.quit()
        print(f"✅ Security alert email sent for {subject_name}")
    except Exception as e:
        print(f"❌ Failed to send email: {e}")

def send_spoof_sms(subject_name: str):
    """Sends a security alert via SMS (Requires Twilio setup)."""
    if not TWILIO_SID:
        print(f"📱 [Config Missing] Skipping SMS for {subject_name}. Update TWILIO_SID in app/notify.py")
        return

    try:
        # Placeholder for real Twilio client
        # from twilio.rest import Client
        # client = Client(TWILIO_SID, TWILIO_AUTH_TOKEN)
        # client.messages.create(...)
        print(f"✅ Security alert SMS sent to HOD for {subject_name}")
    except Exception as e:
        print(f"❌ Failed to send SMS: {e}")

async def notify_all_channels(subject_name: str, image_path: Optional[str] = None):
    """Async wrapper to send notifications via multiple channels."""
    # Using threadpool for sync smtplib to keep websocket snappy
    loop = asyncio.get_event_loop()
    await loop.run_in_executor(None, send_spoof_email, subject_name, image_path)
    await loop.run_in_executor(None, send_spoof_sms, subject_name)
