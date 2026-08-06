import sqlite3
import os
from datetime import datetime

DB_DIR = "database"
DB_PATH = os.path.join(DB_DIR, "patients.db")

def init_reminder_db():
    """
    Initializes the reminders SQLite table if not exists.
    """
    if not os.path.exists(DB_DIR):
        os.makedirs(DB_DIR)
        
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS reminders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            time TEXT NOT NULL,          -- Format 'HH:MM'
            days TEXT NOT NULL,          -- Comma separated days
            category TEXT NOT NULL,      -- 'Medicine', 'Water', 'Exercise', 'Glucose'
            active INTEGER DEFAULT 1,    -- 1=Active, 0=Muted
            google_cal_synced INTEGER DEFAULT 0, -- Track external integration state
            sms_notified INTEGER DEFAULT 0
        )
    """)
    conn.commit()
    conn.close()

def add_reminder(title, time, days, category):
    """
    Saves a preventative wellness reminder schedule into SQLite.
    """
    init_reminder_db()
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    days_str = ",".join(days) if isinstance(days, list) else days
    
    cursor.execute("""
        INSERT INTO reminders (title, time, days, category, active)
        VALUES (?, ?, ?, ?, 1)
    """, (title, time, days_str, category))
    conn.commit()
    conn.close()
    return True

def get_reminders():
    """
    Retrieves all configured reminders.
    """
    init_reminder_db()
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM reminders ORDER BY time ASC")
    rows = cursor.fetchall()
    
    reminders = []
    for row in rows:
        rem = dict(row)
        rem["days"] = rem["days"].split(",") if rem["days"] else []
        rem["active"] = bool(rem["active"])
        reminders.append(rem)
    conn.close()
    return reminders

def toggle_reminder(reminder_id, active_state):
    """
    Mutes or unmutes a specific reminder tracking channel.
    """
    init_reminder_db()
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("UPDATE reminders SET active = ? WHERE id = ?", (1 if active_state else 0, reminder_id))
    conn.commit()
    conn.close()
    return True

def delete_reminder(reminder_id):
    """
    Removes a reminder from SQLite.
    """
    init_reminder_db()
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM reminders WHERE id = ?", (reminder_id,))
    conn.commit()
    conn.close()
    return True

# --- HOOKS FOR FUTURE EXTERNAL INTEGRATIONS ---

def sync_reminders_to_google_calendar(reminder_list):
    """
    Integration Placeholder: Connects to Google Calendar API
    using oauth or service account credentials to sync reminders.
    """
    sync_logs = []
    for rem in reminder_list:
        if rem["active"] and not rem.get("google_cal_synced"):
            sync_logs.append(f"Google Calendar integration triggered: Scheduled '{rem['title']}' at {rem['time']}")
    return sync_logs

def trigger_sms_alerts(reminder_list, user_phone_number):
    """
    Integration Placeholder: Connects to Twilio SMS or Twilio WhatsApp
    service gates to dispatch live text alerts when alarm fires.
    """
    sms_logs = []
    for rem in reminder_list:
        if rem["active"]:
            sms_logs.append(f"SMS Alert queued via Twilio: 'Friendly Reminder - {rem['title']} at {rem['time']}' dispatched to {user_phone_number}")
    return sms_logs
