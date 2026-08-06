import os

def run_companion_chat(chat_history, patient_data, prediction_result, api_key=None):
    """
    Simulates or executes a conversational healthcare chatbot.
    Maintains awareness of the patient's current metrics and calculated risk probability.
    """
    if not api_key:
        api_key = os.environ.get("GEMINI_API_KEY")

    last_message = chat_history[-1]["content"] if chat_history else ""

    # Generate patient context block
    patient_context = f"""
    You are a supportive, knowledgeable digital clinical assistant and diabetes educator.
    You are speaking with a patient named {patient_data.get('name', 'Patient')}.
    Patient metrics:
    - Age: {patient_data['age']} years old
    - BMI: {patient_data['bmi']} kg/m²
    - Fasting Glucose: {patient_data['glucose']} mg/dL
    - Blood Pressure: {patient_data['bloodPressure']} mmHg
    - Calculated Diabetes Risk: {prediction_result['probability']}% ({'High' if prediction_result['has_risk'] else 'Low'} Risk profile)

    Answer the patient's questions about glucose management, exercise physiology, diet, or diabetes.
    Tone: Empathetic, professional, clear, and reassuring.
    Instructions: Always clarify that this is an educational tool, not a replacement for professional primary care, and provide evidence-based guidance.
    """

    if api_key:
        try:
            import google.generativeai as genai
            genai.configure(api_key=api_key)
            
            # Formulate the message flow for traditional google-generativeai chat
            model = genai.GenerativeModel(
                'gemini-1.5-flash',
                system_instruction=patient_context
            )
            
            # Map history into google's expected chat structure
            contents = []
            for msg in chat_history[:-1]:
                role = "user" if msg["role"] == "user" else "model"
                contents.append({"role": role, "parts": [msg["content"]]})
            
            contents.append({"role": "user", "parts": [last_message]})
            
            response = model.generate_content(contents)
            return response.text
        except Exception as e:
            try:
                from google import genai
                client = genai.Client(api_key=api_key)
                
                # Use the standard model generation with config
                response = client.models.generate_content(
                    model='gemini-2.5-flash',
                    contents=[{"role": m["role"], "parts": [{"text": m["content"]}]} for m in chat_history],
                    config={
                        "system_instruction": patient_context
                    }
                )
                return response.text
            except Exception as inner_e:
                pass

    # Conversational fallback logic for common user queries
    query = last_message.lower()
    
    if "rice" in query:
        return """
White polished rice has a high glycemic index (GI ≈ 73) which triggers rapid blood glucose surges. For glycemic management, we recommend replacing white rice with low-GI grains such as:
1. **Brown Rice or Hand-pounded Rice** (moderate portion sizes).
2. **Quinoa or Steel-Cut Oats**.
3. **Broken Wheat (Dalia) or Pearl Millet (Bajra)**.

These alternatives have high fiber envelopes which delay carbohydrate assimilation.
"""
    elif "cure" in query or "reverse" in query:
        return """
Currently, Type-2 Diabetes does not have a permanent clinical "cure." However, it can be put into **remission**! 
Remission is achieved when your average blood sugar levels (HbA1c < 6.5%) remain in the normal range for at least 3 months without any glucose-lowering medication.

This is highly achievable through:
1. **Caloric restriction** and fat-mass reduction (losing 5-10% of body weight improves insulin sensitivity).
2. **Consistent daily physical exercises**.
3. **Low glycemic load eating protocols**.
"""
    elif "fruit" in query or "sugar" in query:
        return """
Patients with diabetes can absolutely eat fruits! Fruits contain essential dietary fibers, vitamins, and minerals. However, you should prioritize low glycemic index fruits and eat them in moderation.

**Excellent Fruits to Eat (Low GI):**
* Apples, Pears, Oranges, Jamun, Guavas, and Berries (Strawberries, Blueberries).

**Fruits to Avoid or Restrict (High GI):**
* Mangoes, Grapes, Pineapples, Bananas, and Watermelons.

*Tip: Always eat whole fruits rather than drinking fruit juices, as juicing removes the fiber, leading to sudden glucose surges.*
"""
    elif "glucose" in query or "level" in query:
        return f"""
Standard clinical glucose targets for adults are as follows:
* **Fasting Blood Glucose:** Under 100 mg/dL is normal. 100-125 mg/dL suggests pre-diabetes, and 126+ mg/dL indicates potential diabetes. (Your current level: **{patient_data['glucose']} mg/dL**).
* **Postprandial (2 hours after meals):** Under 140 mg/dL is ideal.

We strongly suggest checking your HbA1c to get a 3-month fasting average for diagnostic verification.
"""

    return f"I am your AI Healthcare Companion. I can assist with queries regarding your current profile ({prediction_result['probability']}% risk). Feel free to ask about dietary protocols, fitness regimens, or glycemic targets!"
