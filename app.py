import os
import streamlit as st
from datetime import datetime

# Import Python modules from agent directory
from agent.predictor import predict_diabetes
from agent.explanation import generate_ai_explanation
from agent.report import assemble_health_report
from agent.diet import generate_diet_recommendation
from agent.exercise import generate_exercise_recommendation
from agent.chatbot import run_companion_chat
from agent.database import save_patient_record, get_patient_records, delete_patient_record
from agent.pdf_generator import generate_pdf_report
from agent.email_sender import send_pdf_report_email
from agent.reminder import add_reminder, get_reminders, toggle_reminder, delete_reminder
from agent.utils import inject_clinical_custom_css, format_indicator_status

# Page Configurations
st.set_page_config(
    page_title="Diabetes Risk Intelligence Agent",
    page_icon="🧬",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Load Visual Theme Styling
inject_clinical_custom_css()

# Session State Initializations
if "prediction_result" not in st.session_state:
    st.session_state.prediction_result = None
if "explanation_text" not in st.session_state:
    st.session_state.explanation_text = ""
if "diet_plan" not in st.session_state:
    st.session_state.diet_plan = ""
if "exercise_plan" not in st.session_state:
    st.session_state.exercise_plan = ""
if "chat_messages" not in st.session_state:
    st.session_state.chat_messages = [
        {"role": "assistant", "content": "Welcome to your AI Clinical Companion. Ask me any questions regarding your glycemic indices, insulin targets, or preventative nutrition."}
    ]
if "active_tab" not in st.session_state:
    st.session_state.active_tab = "Assessment"

# Header UI Banner
st.markdown("""
<div style="background-color: rgba(17, 24, 39, 0.6); padding: 1.5rem; border-radius: 15px; border: 1px solid rgba(255,255,255,0.05); margin-bottom: 2rem;">
    <h1 style="margin:0; font-size: 2.2rem; font-weight: 800; background: linear-gradient(90deg, #10b981, #14b8a6, #06b6d4); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">
        🧬 Diabetes Risk Intelligence Agent
    </h1>
    <p style="margin: 0.5rem 0 0 0; color: #94a3b8; font-size: 0.9rem; line-height: 1.5;">
        Comprehensive Clinical Expert Pipeline evaluating physiological, metabolic, and glycemic biomarkers with active patient history logging, medical chat, and custom lifestyle compilers.
    </p>
</div>
""", unsafe_allow_html=True)

# ----------------- SIDEBAR: PATIENT METRICS ENTRY -----------------
with st.sidebar:
    st.markdown("### 📋 Patient Demographics & Lab Metrics")
    
    patient_name = st.text_input("Patient Name", value="Jane Doe")
    patient_gender = st.selectbox("Gender", ["Female", "Male", "Other"])
    
    st.markdown("---")
    
    # Biometric inputs
    age = st.slider("Patient Age", min_value=1, max_value=110, value=33)
    pregnancies = st.slider("Pregnancy Cycles", min_value=0, max_value=18, value=1 if patient_gender == "Female" else 0)
    bmi = st.slider("Body Mass Index (BMI)", min_value=10.0, max_value=65.0, value=26.5, step=0.1)
    dpf = st.slider("Diabetes Pedigree Function (DPF)", min_value=0.08, max_value=2.50, value=0.47, step=0.01)
    skin_thickness = st.slider("Triceps Skin Fold (mm)", min_value=0, max_value=99, value=20)
    
    st.markdown("---")
    
    # Lab markers
    glucose = st.number_input("Plasma Glucose (mg/dL)", min_value=0, max_value=400, value=115)
    insulin = st.number_input("Insulin (mu U/mL)", min_value=0, max_value=900, value=79)
    blood_pressure = st.number_input("Blood Pressure (diastolic mmHg)", min_value=0, max_value=220, value=80)
    
    st.markdown("---")
    
    # Execution block trigger
    run_engine = st.button("🚀 Process Intelligence Engine", use_container_width=True)

# Package values for modular transfer
patient_data = {
    "name": patient_name,
    "gender": patient_gender,
    "age": age,
    "pregnancies": pregnancies,
    "bmi": bmi,
    "dpf": dpf,
    "skinThickness": skin_thickness,
    "glucose": glucose,
    "insulin": insulin,
    "bloodPressure": blood_pressure
}

# ----------------- MAIN ACTION LOGIC -----------------
if run_engine or st.session_state.prediction_result is None:
    # 1. Prediction Module
    prediction = predict_diabetes(pregnancies, glucose, blood_pressure, skin_thickness, insulin, bmi, dpf, age)
    st.session_state.prediction_result = prediction
    
    # 2. AI Explanation Module (Run eagerly or cached)
    with st.spinner("Analyzing risk parameters and compiling clinical report..."):
        explanation = generate_ai_explanation(patient_data, prediction)
        st.session_state.explanation_text = explanation
        
        # 3. Diet Recommendation Module
        diet = generate_diet_recommendation(patient_data, prediction)
        st.session_state.diet_plan = diet
        
        # 4. Exercise Recommendation Module
        exercise = generate_exercise_recommendation(patient_data, prediction)
        st.session_state.exercise_plan = exercise

# Retrieve cached values
prediction = st.session_state.prediction_result
explanation = st.session_state.explanation_text
diet = st.session_state.diet_plan
exercise = st.session_state.exercise_plan

# ----------------- MAIN PAGE UI LAYOUT -----------------

# Dynamic Top Banner metrics
col_prob, col_risk, col_glucose, col_bmi = st.columns(4)
with col_prob:
    st.metric(label="Risk Probability", value=f"{prediction['probability']}%", delta="High Potential" if prediction['has_risk'] else "Safe Index", delta_color="inverse")
with col_risk:
    status_text = "🔴 HIGH RISK" if prediction['has_risk'] else "🟢 LOW RISK"
    st.metric(label="Risk Category", value=status_text)
with col_glucose:
    st.metric(label="Plasma Glucose", value=f"{glucose} mg/dL", delta="Elevated" if glucose > 100 else "Normal")
with col_bmi:
    st.metric(label="Body Mass Index", value=f"{bmi} kg/m²", delta="Overweight" if bmi >= 25 else "Normal")

st.markdown("<br>", unsafe_allow_html=True)

# Dashboard Sections: Tabs Layout
tab_assess, tab_diet, tab_exercise, tab_chat, tab_reminders, tab_history = st.tabs([
    "🩺 Assessment Report", 
    "🥗 Nutrition Protocol", 
    "🏃 Conditioning Plan", 
    "💬 Clinical AI Companion", 
    "🔔 Preventive Reminders", 
    "🗃️ Patient Logs & History"
])

# --- TAB 1: ASSESSMENT REPORT & DISPATCH ---
with tab_assess:
    col_rep, col_act = st.columns([2, 1])
    
    with col_rep:
        st.markdown("### 🧬 Integrated Health Assessment")
        st.markdown(explanation)
        
        st.markdown("---")
        st.markdown("#### Primary Biomarkers Evaluation")
        report_data = assemble_health_report(patient_name, patient_data, prediction, explanation)
        for ind in report_data["indicators"]:
            status_badge = format_indicator_status(ind["status"])
            st.markdown(f"**{ind['parameter']}:** `{ind['value']}` | {status_badge} — *{ind['message']}*")
            
    with col_act:
        st.markdown("### 📤 Dossier Dispatch & PDF Compilation")
        st.info("Compile a highly structured clinical PDF report containing all predictive outputs and diagnostic explanations for printing or patient transmission.")
        
        # Generate the PDF file on demand
        pdf_path = generate_pdf_report(patient_name, patient_data, prediction, explanation, diet, exercise)
        
        # 1. PDF Download button
        with open(pdf_path, "rb") as f:
            pdf_bytes = f.read()
            st.download_button(
                label="📥 Download Clinical PDF Dossier",
                data=pdf_bytes,
                file_name=os.path.basename(pdf_path),
                mime="application/pdf",
                use_container_width=True
            )
            
        st.markdown("---")
        
        # 2. Email Section
        st.markdown("#### ✉️ Receive Report")
        st.write("Enter your email address to receive your complete health report.")
        rec_email = st.text_input("Email Address", placeholder="patient@example.com", key="patient_report_email")
        submit_btn = st.button("Submit", use_container_width=True, key="submit_report_email")
        
        if submit_btn:
            import re
            email_pattern = r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$"
            if not rec_email or not re.match(email_pattern, rec_email.strip()):
                st.error("❌ Failed to send email.\nSMTP error: Invalid email format.")
            else:
                with st.spinner("Sending report..."):
                    dispatch_result = send_pdf_report_email(rec_email.strip(), pdf_path, patient_name)
                    if dispatch_result["success"]:
                        st.success(f"✅ Report sent successfully to {rec_email.strip()}")
                        # Display outbound logs
                        st.markdown("##### Outbound SMTP Server Logs:")
                        for log in dispatch_result["logs"]:
                            st.caption(f"⚙️ {log}")
                    else:
                        st.error(dispatch_result["message"])

        st.markdown("---")
        st.markdown("##### 📁 History Persistence")
        save_db_btn = st.button("💾 Commit Record to Database", use_container_width=True)
        if save_db_btn:
            save_patient_record(
                patient_name, age, patient_gender, pregnancies, glucose, blood_pressure, skin_thickness, insulin, bmi, dpf,
                prediction, explanation, diet, exercise
            )
            st.success(f"Dossier for patient '{patient_name}' successfully committed to SQLite database patients.db!")

# --- TAB 2: DIET REC ---
with tab_diet:
    st.markdown("### 🥗 Customized Indian Glycemic Nutrition Protocol")
    st.markdown(diet)

# --- TAB 3: EXERCISE REC ---
with tab_exercise:
    st.markdown("### 🏃 Cardio-Metabolic Conditioning & Strength Regimens")
    st.markdown(exercise)

# --- TAB 4: AI COMPANION CHAT ---
with tab_chat:
    st.markdown("### 💬 Clinical Medical Companion Chat")
    st.caption("Ask questions about glycemic diets, glucose readings, insulin management, or preventative techniques. The AI remembers the current patient's biomarker statistics during this session.")
    
    # Display message history
    for msg in st.session_state.chat_messages:
        with st.chat_message(msg["role"]):
            st.markdown(msg["content"])
            
    # Process user query
    user_query = st.chat_input("Ask a clinical query...")
    if user_query:
        st.session_state.chat_messages.append({"role": "user", "content": user_query})
        with st.chat_message("user"):
            st.markdown(user_query)
            
        with st.spinner("AI Companion analyzing clinical context..."):
            ai_response = run_companion_chat(st.session_state.chat_messages, patient_data, prediction)
            st.session_state.chat_messages.append({"role": "assistant", "content": ai_response})
            with st.chat_message("assistant"):
                st.markdown(ai_response)

# --- TAB 5: PREVENTIVE REMINDERS ---
with tab_reminders:
    st.markdown("### 🔔 Wellness Reminder Scheduler")
    
    col_add_rem, col_rem_list = st.columns([1, 2])
    
    with col_add_rem:
        st.markdown("#### ➕ Add New Wellness Alarm")
        rem_title = st.text_input("Alarm Title / Med Name", placeholder="Take Metformin (500mg)")
        rem_time = st.text_input("Trigger Time (HH:MM)", value="09:00")
        rem_cat = st.selectbox("Category", ["Medicine", "Water Intake", "Exercise Run", "Glucose Check"])
        rem_days = st.multiselect("Repeat Days", ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], default=["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"])
        
        deploy_btn = st.button("Deploy Alarm Trigger", use_container_width=True)
        if deploy_btn:
            if not rem_title or not rem_time:
                st.error("Please provide both a Title and Time for this reminder.")
            else:
                add_reminder(rem_title, rem_time, rem_days, rem_cat)
                st.success(f"Alarm '{rem_title}' deployed successfully!")
                
    with col_rem_list:
        st.markdown("#### ⏰ Patient Active Preventive Timers")
        all_reminders = get_reminders()
        
        if not all_reminders:
            st.info("No wellness alarms are scheduled currently.")
        else:
            for rem in all_reminders:
                col_rem_info, col_rem_act = st.columns([3, 1])
                with col_rem_info:
                    st.markdown(f"**{rem['title']}** — `{rem['time']}` ({', '.join(rem['days'])})")
                    st.caption(f"Category: {rem['category']} | Status: {'🟢 Active' if rem['active'] else '⚪ Muted'}")
                with col_rem_act:
                    # Toggle Button
                    state_lbl = "Mute" if rem['active'] else "Unmute"
                    if st.button(state_lbl, key=f"toggle_{rem['id']}"):
                        toggle_reminder(rem['id'], not rem['active'])
                        st.rerun()
                        
                    # Delete Button
                    if st.button("Delete", key=f"del_{rem['id']}"):
                        delete_reminder(rem['id'])
                        st.rerun()

# --- TAB 6: HISTORICAL DATABASE LOGS ---
with tab_history:
    st.markdown("### 🗃️ Historical Saved Patient Diagnostic Records")
    saved_records = get_patient_records()
    
    if not saved_records:
        st.info("No historical records discovered in the patients.db database.")
    else:
        for idx, rec in enumerate(saved_records):
            with st.expander(f"📁 {rec['name']} | Risk: {rec['prediction_result'].get('probability', '0%')} | {rec['timestamp']}"):
                col_rec_meta, col_rec_act = st.columns([3, 1])
                with col_rec_meta:
                    st.markdown(f"**Patient Details:** Age: `{rec['age']}` | Gender: `{rec['gender']}` | Pregnancies: `{rec['pregnancies']}`")
                    st.markdown(f"**Metabolic Biomarkers:** Glucose: `{rec['glucose']} mg/dL` | BP: `{rec['blood_pressure']} mmHg` | BMI: `{rec['bmi']} kg/m²` | Insulin: `{rec['insulin']} uU/mL` | DPF: `{rec['dpf']}`")
                    st.markdown("**AI Explanation Summary:**")
                    st.caption(rec['explanation'][:500] + "...")
                with col_rec_act:
                    # Load back to state
                    if st.button("🔄 Load Dossier to Form", key=f"load_{rec['id']}"):
                        # Repopulate sidebar is completed dynamically via Streamlit state
                        st.session_state.prediction_result = rec['prediction_result']
                        st.session_state.explanation_text = rec['explanation']
                        st.session_state.diet_plan = rec['diet_plan']
                        st.session_state.exercise_plan = rec['exercise_plan']
                        st.success(f"Dossier for {rec['name']} reloaded into active memory!")
                        st.rerun()
                        
                    # Delete from database
                    if st.button("🗑️ Delete Record", key=f"del_rec_{rec['id']}"):
                        delete_patient_record(rec['id'])
                        st.success("Record deleted successfully!")
                        st.rerun()
