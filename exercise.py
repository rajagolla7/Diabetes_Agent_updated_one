import os

def generate_exercise_recommendation(patient_data, prediction_result, api_key=None):
    """
    Generates tailored exercise protocols based on age, BMI, and blood pressure.
    Uses Google Gemini API if available, otherwise falls back to a clinically sound fitness layout.
    """
    if not api_key:
        api_key = os.environ.get("GEMINI_API_KEY")

    prompt = f"""
    Design a customized metabolic conditioning and exercise regimen for a patient with:
    Age: {patient_data['age']} years old
    BMI: {patient_data['bmi']} kg/m²
    Cardiovascular Blood Pressure: {patient_data['bloodPressure']} mmHg
    Calculated Diabetes Risk Score: {prediction_result['probability']}%

    Provide a structured, professional markdown document containing:
    1. Exercise Physiology Focus: How physical movement directly improves insulin sensitivity for this profile.
    2. Weekly Schedule (Monday - Sunday) with dedicated blocks.
    3. Detailed Exercises: Specify frequency, duration, and intensity for:
       - Walking
       - Cycling (or indoor stationary)
       - Yoga (especially glycemic-improving poses)
       - Stretching & Mobility
    4. Duration guidelines and target heart rates.
    5. Clinical safety precautions and warnings based on their blood pressure.
    """

    if api_key:
        try:
            import google.generativeai as genai
            genai.configure(api_key=api_key)
            model = genai.GenerativeModel('gemini-1.5-flash')
            response = model.generate_content(prompt)
            return response.text
        except Exception as e:
            try:
                from google import genai
                client = genai.Client(api_key=api_key)
                response = client.models.generate_content(
                    model='gemini-2.5-flash',
                    contents=prompt
                )
                return response.text
            except Exception as inner_e:
                pass

    # High-quality fallback conditioning layout
    cardio_duration = "30-40 minutes"
    cardio_freq = "4-5 days a week"
    safety_message = "Ensure BP is below 140/90 mmHg before executing vigorous cardiorespiratory training." if patient_data['bloodPressure'] > 85 else "Blood pressure is standard; proceed with normal safety guidelines."

    fallback_exercise = f"""
### Cardio-Metabolic Physical Conditioning Protocol

This exercise protocol is designed for a patient of age **{patient_data['age']} years** with a body mass index of **{patient_data['bmi']} kg/m²** and a diastolic blood pressure of **{patient_data['bloodPressure']} mmHg**.

#### 1. Physiology Focus: Why Exercise Lowers Glucose
Muscular physical contractions promote independent translocation of **GLUT-4 transporter** vesicles to cell membranes, clearing circulating glucose directly from bloodstream pathways *without* relying on insulin mechanisms.

#### 2. Weekly Conditioning Schedule:
* **Monday, Wednesday, Friday:** Cardiorespiratory conditioning (Fast Walking or Light Cycling) & Stretching.
* **Tuesday, Thursday:** Strength Endurance (Bodyweight squats, wallsits, lunges) and restorative Yoga.
* **Saturday:** Flexibility, Balance, and restorative Yoga.
* **Sunday:** Active Recovery / Rest Day.

#### 3. Core Exercises:
* **Walking:** 
  * *Frequency:* 5 days a week.
  * *Duration:* {cardio_duration}.
  * *Intensity:* Moderate, brisk pace (approx. 100-110 steps per minute).
* **Cycling:**
  * *Frequency:* 2 days a week (as a cardiorespiratory alternative).
  * *Duration:* 25-30 minutes.
  * *Intensity:* Comfortable cadence (60-70 RPM) on flat terrain or stationary trainer.
* **Yoga (Glycemic Core Focus):**
  * *Frequency:* 3 days a week.
  * *Recommended Poses:* Mandukasana (Frog Pose), Dhanurasana (Bow Pose), and Ardha Matsyendrasana (Half Fish Pose) which stimulate pancreas blood flow.
* **Stretching & Mobility:**
  * *Frequency:* Everyday (post-cardio or evening).
  * *Duration:* 10 minutes.
  * *Focus:* Hamstrings, calves, quadriceps, and lower back.

#### 4. Safety Considerations & Warnings:
* **Blood Pressure Check:** {safety_message}
* **Hydration:** Consume 250ml of water prior to training sessions.
* **Hypoglycemia Warning:** Keep a small fast-absorbing sugar source (e.g., fruit juice or glucose tablets) near training setups in case blood sugar levels drop rapidly.
"""
    return fallback_exercise
