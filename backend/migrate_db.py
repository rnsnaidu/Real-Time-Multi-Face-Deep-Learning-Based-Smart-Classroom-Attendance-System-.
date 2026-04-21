import sqlite3
import os

db_path = 'attendance_v2.db'
if os.path.exists(db_path):
    try:
        conn = sqlite3.connect(db_path)
        # Check if column already exists
        cursor = conn.execute("PRAGMA table_info(users)")
        columns = [column[1] for column in cursor.fetchall()]
        
        if 'biometric_path' not in columns:
            conn.execute('ALTER TABLE users ADD COLUMN biometric_path TEXT')
            conn.commit()
            print("✅ biometric_path column added to users table.")
        else:
            print("ℹ️ biometric_path column already exists.")
        conn.close()
    except Exception as e:
        print(f"❌ Error during migration: {e}")
else:
    print(f"❌ Database not found at {db_path}")
