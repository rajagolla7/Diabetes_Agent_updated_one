def assemble_health_report(patient_name, patient_data, prediction, ai_explanation):
    """
    Assembles a standardized diagnostic health report combining prediction results,
    physiological factors, and AI-driven clinical reasoning.
    """
    risk_level = "HIGH" if prediction['has_risk'] else "LOW"
    
    # Analyze key indicators
    indicators = []
    if patient_data['glucose'] > 140:
        indicators.append({"parameter": "Glucose", "value": f"{patient_data['glucose']} mg/dL", "status": "Critical", "message": "Severely elevated fasting blood sugars."})
    elif patient_data['glucose'] > 100:
        indicators.append({"parameter": "Glucose", "value": f"{patient_data['glucose']} mg/dL", "status": "Elevated", "message": "Pre-diabetic glucose levels."})
    else:
        indicators.append({"parameter": "Glucose", "value": f"{patient_data['glucose']} mg/dL", "status": "Normal", "message": "Healthy fasting blood sugars."})

    if patient_data['bmi'] >= 30.0:
        indicators.append({"parameter": "BMI", "value": f"{patient_data['bmi']} kg/m²", "status": "Critical", "message": "Obesity range BMI; severe insulin strain risk."})
    elif patient_data['bmi'] >= 25.0:
        indicators.append({"parameter": "BMI", "value": f"{patient_data['bmi']} kg/m²", "status": "Elevated", "message": "Overweight range BMI."})
    else:
        indicators.append({"parameter": "BMI", "value": f"{patient_data['bmi']} kg/m²", "status": "Normal", "message": "Healthy body weight."})

    if patient_data['bloodPressure'] >= 90:
        indicators.append({"parameter": "Blood Pressure", "value": f"{patient_data['bloodPressure']} mmHg", "status": "Critical", "message": "Hypertensive levels."})
    elif patient_data['bloodPressure'] >= 80:
        indicators.append({"parameter": "Blood Pressure", "value": f"{patient_data['bloodPressure']} mmHg", "status": "Elevated", "message": "Pre-hypertensive levels."})
    else:
        indicators.append({"parameter": "Blood Pressure", "value": f"{patient_data['bloodPressure']} mmHg", "status": "Normal", "message": "Normal blood pressure."})

    report = {
        "metadata": {
            "title": "Diabetes Preventative Risk Assessment",
            "patient_name": patient_name,
            "risk_level": risk_level,
            "probability": f"{prediction['probability']}%",
            "method": prediction['method']
        },
        "patient_metrics": patient_data,
        "indicators": indicators,
        "ai_explanation": ai_explanation,
        "general_recommendations": [
            "Initiate quarterly blood screening metrics monitoring.",
            "Establish structured metabolic physical training regimens.",
            "Schedule consultations with Certified Diabetes Educators (CDE).",
            "Reduce total refined carbohydrates and sugary items intake."
        ]
    }
    return report
