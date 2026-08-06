import os
import sqlite3
import json
from datetime import datetime

DB_DIR = "database"
DB_PATH = os.path.join(DB_DIR, "patients.db")

def init_db():
    """
    Initializes the SQLite database tables if they do not exist.
    """
    if not os.path.exists(DB_DIR):
        os.makedirs(DB_DIR)
        
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS patient_history (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            age INTEGER,
            gender TEXT,
            pregnancies INTEGER,
            glucose REAL,
            blood_pressure REAL,
            skin_thickness REAL,
            insulin REAL,
            bmi REAL,
            dpf REAL,
            prediction_result TEXT, -- Stored as JSON string
            explanation TEXT,
            diet_plan TEXT,
            exercise_plan TEXT,
            timestamp TEXT
        )
    """)
    conn.commit()
    conn.close()

def save_patient_record(name, age, gender, pregnancies, glucose, blood_pressure, skin_thickness, insulin, bmi, dpf, prediction, explanation="", diet_plan="", exercise_plan=""):
    """
    Saves a complete clinical patient record to SQLite.
    """
    init_db()
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    pred_json = json.dumps(prediction)
    
    cursor.execute("""
        INSERT INTO patient_history (
            name, age, gender, pregnancies, glucose, blood_pressure, skin_thickness, insulin, bmi, dpf, prediction_result, explanation, diet_plan, exercise_plan, timestamp
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    """, (
        name, age, gender, pregnancies, glucose, blood_pressure, skin_thickness, insulin, bmi, dpf, pred_json, explanation, diet_plan, exercise_plan, timestamp
    ))
    
    conn.commit()
    conn.close()
    return True

def get_patient_records():
    """
    Retrieves all saved diagnostic clinical patient records.
    """
    init_db()
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    cursor = conn.cursor()
    
    cursor.execute("SELECT * FROM patient_history ORDER BY id DESC")
    rows = cursor.fetchall()
    
    records = []
    for row in rows:
        record = dict(row)
        # Parse prediction JSON string back to dict
        try:
            record["prediction_result"] = json.loads(record["prediction_result"])
        except:
            record["prediction_result"] = {}
        records.append(record)
        
    conn.close()
    return records

def delete_patient_record(record_id):
    """
    Deletes a patient diagnostic record from history.
    """
    init_db()
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("DELETE FROM patient_history WHERE id = ?", (record_id,))
    conn.commit()
    conn.close()
    return True
