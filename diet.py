import os

def generate_diet_recommendation(patient_data, prediction_result, api_key=None):
    """
    Generates glycemic-friendly Indian diet recommendations tailored to glucose/BMI metrics.
    Uses Google Gemini API if available, otherwise falls back to a high-quality nutritional matrix.
    """
    if not api_key:
        api_key = os.environ.get("GEMINI_API_KEY")

    prompt = f"""
    Create a highly customized, glycemic-friendly medical nutritional therapy plan for an Indian patient with:
    Age: {patient_data['age']} years old
    BMI: {patient_data['bmi']} kg/m²
    Glucose: {patient_data['glucose']} mg/dL
    Calculated Diabetes Risk: {prediction_result['probability']}%

    Provide a structured, beautifully formatted markdown document containing:
    1. Primary Nutritional Goals based on their BMI and Glucose.
    2. Indian Glycemic-Index (GI) Guidelines: Specific Indian foods to prioritize (e.g., ragi, oats, brown rice) and avoid (e.g., maida, white rice).
    3. Full 1-Day Sample Indian Meal Plan (Breakfast, Mid-morning Snack, Lunch, Evening Snack, Dinner) with estimated macronutrient ratios.
    4. Recommended daily Water Intake.
    5. Actionable grocery list recommendations.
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

    # High-quality fallback Indian diet plan
    breakfast = "Stuffed Methi Roti (2 pcs) with mint chutney OR 2 Egg whites with spinach and 1 cup of unsweetened oats porridge."
    mid_snack = "A small handful of raw walnuts/almonds (approx 30g) OR 1 bowl of freshly sliced cucumber and jamun."
    lunch = "1 cup of brown rice or quinoa, 1 bowl of mixed dal, 1 cup of raw cucumber-tomato salad, and 1 cup of boiled bhindi/okra."
    eve_snack = "1 cup of roasted chana (chickpeas) with green tea (no sugar)."
    dinner = "2 pcs of multigrain chapati (with wheat, ragi, and jowar), 1 bowl of paneer bhurji (cottage cheese) OR boiled chicken breast curry, with a side of steamed broccoli."
    water_intake = "2.5 to 3.0 Liters daily (approx. 10-12 glasses) to facilitate systemic renal filtration."

    fallback_diet = f"""
### Personalized Glycemic-Index Indian Nutrition Plan

This meal protocol is structured specifically for a patient with a BMI of **{patient_data['bmi']} kg/m²** and a fasting glucose level of **{patient_data['glucose']} mg/dL**.

#### 1. Primary Nutritional Goals:
* **Glycemic Control:** Focus on complex, slow-burning carbohydrates with low glycemic loads (GI < 55) to avoid post-meal glucose spikes.
* **Caloric Structuring:** Reduce overall saturated lipids while boosting dietary fibers to encourage vascular health and insulin sensitivity.

#### 2. Sample 1-Day Indian Glycemic Meal Plan:
* **Breakfast (08:30 AM):** {breakfast}
* **Mid-Morning Snack (11:00 AM):** {mid_snack}
* **Lunch (01:30 PM):** {lunch}
* **Evening Snack (05:00 PM):** {eve_snack}
* **Dinner (08:00 PM):** {dinner}

#### 3. Recommended Water Intake:
* **Target:** {water_intake}

#### 4. Indian Foods to Avoid:
* **Refined Carbs:** Maida, white bread, samosas, white rice, naan, and bakery sweets.
* **Sugars & Trans-fats:** Jaggery, white table sugars, honey, fruit juices (which lack fiber), and foods fried in palm oil/ghee.

#### 5. Practical Lifestyle Tips:
* Adopt the **USDA Plate Method**: fill half your plate with non-starchy leafy greens, 1/4 with lean proteins, and 1/4 with complex grains.
* Maintain a regular eating window and avoid eating heavy meals after 08:30 PM.
"""
    return fallback_diet
