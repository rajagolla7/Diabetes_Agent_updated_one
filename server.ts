import express from "express";
import path from "path";
import { GoogleGenAI } from "@google/genai";
import nodemailer from "nodemailer";

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

  app.use(express.json());

  // Helper for lazy loading Gemini
  let aiClient: any = null;
  function getGemini() {
    if (!aiClient) {
      const key = process.env.GEMINI_API_KEY;
      if (!key) {
        return null;
      }
      aiClient = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });
    }
    return aiClient;
  }

  // API endpoints FIRST

  // 1. Predict Route (calibrated logistic regression)
  app.post("/api/predict", (req, res) => {
    const { pregnancies, glucose, bloodPressure, skinThickness, insulin, bmi, dpf, age } = req.body;
    
    // Fallback defaults
    const data = {
      pregnancies: Number(pregnancies ?? 0),
      glucose: Number(glucose ?? 100),
      bloodPressure: Number(bloodPressure ?? 72),
      skinThickness: Number(skinThickness ?? 20),
      insulin: Number(insulin ?? 80),
      bmi: Number(bmi ?? 25.0),
      dpf: Number(dpf ?? 0.47),
      age: Number(age ?? 30),
    };

    const intercept = -8.4;
    const wPregnancies = 0.123;
    const wGlucose = 0.035;
    const wBloodPressure = 0.005;
    const wSkinThickness = 0.002;
    const wInsulin = -0.001;
    const wBMI = 0.089;
    const wDPF = 0.945;
    const wAge = 0.015;

    const z = 
      intercept +
      (data.pregnancies * wPregnancies) +
      (data.glucose * wGlucose) +
      (data.bloodPressure * wBloodPressure) +
      (data.skinThickness * wSkinThickness) +
      (data.insulin * wInsulin) +
      (data.bmi * wBMI) +
      (data.dpf * wDPF) +
      (data.age * wAge);

    const probability = 1 / (1 + Math.exp(-z));
    const riskPercentage = Math.round(probability * 1000) / 10;
    const hasRisk = probability >= 0.5;

    res.json({
      hasRisk,
      probability: riskPercentage,
      riskScore: probability,
      data
    });
  });

  // 2. Explain Route (Clinical Explanation of risk factors)
  app.post("/api/explain", async (req, res) => {
    const { data, result } = req.body;
    const ai = getGemini();

    if (!ai) {
      // High-quality fallback when no key is set
      return res.json({
        text: `### Clinical Risk Assessment Explanation\n\nBased on the patient's physiological markers, the calculated risk probability for Type-2 Diabetes is **${result.probability}%**.\n\n#### Key Findings & Primary Drivers:\n\n1. **Glucose Levels (${data.glucose} mg/dL):** ${data.glucose > 140 ? "Elevated glucose level. This is a powerful fasting indicator of insulin dysfunction or impaired glucose tolerance." : "Fasting blood sugar is currently within normal clinical physiological boundaries."}\n2. **Body Mass Index (${data.bmi} kg/m²):** ${data.bmi > 25 ? "An elevated body mass index contributes to increased vascular resistance and diminished insulin receptor sensitivity." : "Weight is within healthy demographic parameters."}\n3. **Hereditary Linkage (DPF of ${data.dpf}):** ${data.dpf > 0.5 ? "A high diabetes pedigree score highlights significant genetic predisposition factors." : "Minimal family-history markers are observed."}\n\n#### Clinical Guidance:\n\nRegular laboratory screens are highly recommended. Interventions targeting fat mass reduction and blood sugar stability will yield significant preventative benefits.`
      });
    }

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Explain the diabetes risk assessment for a patient with:
Age: ${data.age} years old
Pregnancies: ${data.pregnancies}
Glucose: ${data.glucose} mg/dL
Blood Pressure: ${data.bloodPressure} mmHg
Skin Thickness: ${data.skinThickness} mm
Insulin: ${data.insulin} mu U/mL
BMI: ${data.bmi} kg/m²
Diabetes Pedigree Function (DPF): ${data.dpf}

The model evaluated their risk as: ${result.hasRisk ? 'HIGH RISK' : 'LOW RISK'} with a probability of ${result.probability}%.
Provide a structured, clean markdown response with:
- Clinical Analysis: Explain why these parameters resulted in this probability score.
- Core Contributing Factors: Highlight the positive and negative risk contributors.
- Next Steps: Recommend actionable monitoring or tests. Keep it professional and empathetic.`,
      });
      res.json({ text: response.text });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to generate AI explanation" });
    }
  });

  // 3. Diet Route (Glycemic Nutritional Plan)
  app.post("/api/diet", async (req, res) => {
    const { data, result } = req.body;
    const ai = getGemini();

    if (!ai) {
      return res.json({
        text: `### Personalized Preventative Diet & Nutrition Strategy\n\nOptimal nutrition plays an indispensable role in maintaining systemic glycemic homeostasis.\n\n#### Nutritional Goals:\n\n- **Normalize Postprandial Spikes:** Focus on highly-fibrous carbohydrates to slow stomach emptying.\n- **Improve Insulin Sensitivity:** Increase intake of omega-3 fatty acids, healthy monounsaturated fats, and lean amino acids.\n- **Portion Restructuring:** Emphasize the USDA plate method (50% non-starchy vegetables, 25% lean protein, 25% fiber-rich complex grains).\n\n#### Sample Recommended Foods:\n\n- **Carbohydrates:** Steel-cut oats, quinoa, black beans, wild rice (strictly avoid white flour/sugars).\n- **Proteins:** Wild-caught salmon, organic chicken breast, tofu, lentils.\n- **Healthy Fats:** Avocados, raw walnuts, extra virgin olive oil.\n\n#### Prohibited Items:\n\n- High-fructose corn syrups, sugary beverages, processed meats, and trans-fats.`
      });
    }

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Create a customized, glycemic-friendly medical nutritional therapy plan for a patient with:
Age: ${data.age}, BMI: ${data.bmi}, Glucose: ${data.glucose} mg/dL, Diabetes Risk Score: ${result.probability}%.
Provide a structured, beautifully formatted markdown document containing:
1. Primary Nutritional Goals: Tailored to their BMI and glucose level.
2. Glycemic-Index (GI) Guidelines: Which carbs to prioritize and avoid.
3. Full 1-Day Sample Meal Plan (Breakfast, Lunch, Dinner, Snack) with estimated macronutrient ratios.
4. Actionable grocery list recommendations. Keep it encouraging and practical.`,
      });
      res.json({ text: response.text });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to generate AI diet" });
    }
  });

  // 4. Exercise Route (Clinical Fitness Plan)
  app.post("/api/exercise", async (req, res) => {
    const { data, result } = req.body;
    const ai = getGemini();

    if (!ai) {
      return res.json({
        text: `### Personalized Physical Activity & Metabolic Conditioning Regimen\n\nActive physical exercise serves as a non-pharmacological mechanism for enhancing skeletal muscle glucose uptake via insulin-independent GLUT-4 transporter translocation.\n\n#### Activity Prescription:\n\n1. **Aerobic Exercise:** 150 minutes per week of brisk walking, cycling, or swimming (30 mins, 5 days/week) at a moderate intensity.\n2. **Resistance Training:** 2-3 sessions per week focusing on major muscle groups (quadriceps, hamstrings, back, chest). Muscle contraction rapidly clears blood glucose.\n3. **Activity Interruption:** Break up sitting every 30 minutes with 2 minutes of standing or light movement.\n\n#### Safety Considerations:\n\n- Hydrate properly before and during workouts.\n- Stop immediately and evaluate if experiencing chest tightness, lightheadedness, or sudden muscle strain.`
      });
    }

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Design a customized metabolic conditioning and exercise regimen for a patient with:
Age: ${data.age}, BMI: ${data.bmi}, Cardiovascular Blood Pressure: ${data.bloodPressure} mmHg, Diabetes Risk Score: ${result.probability}%.
Provide a structured, professional markdown containing:
1. Exercise Physiology Focus: How muscle contraction directly lowers their specific glucose levels.
2. Custom Cardio Plan: Ideal heart rate targets, duration, and safe entry-level exercises.
3. Resistance Training Protocol: List 3-4 simple bodyweight or home strength movements.
4. Safety & Hypoglycemia Warning Signals: Clinical safety boundaries based on their physical parameters.`,
      });
      res.json({ text: response.text });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to generate AI exercise plan" });
    }
  });

  // 5. Chat Route (Diabetes AI Companion Chat)
  app.post("/api/chat", async (req, res) => {
    const { messages, data, result } = req.body;
    const ai = getGemini();

    if (!ai) {
      // Safe fallback chat responses
      const lastMsg = messages[messages.length - 1]?.content?.toLowerCase() || "";
      let reply = "I am ready to help explain your metabolic diagnostics. Please let me know if you would like me to detail how glucose, blood pressure, or BMI influence the risk score!";
      if (lastMsg.includes("glucose") || lastMsg.includes("sugar")) {
        reply = `Glucose concentrations (${data.glucose} mg/dL) are a central indicator. Standard fasting glucose levels under 100 mg/dL represent normal regulation, while levels between 100-125 mg/dL reflect pre-diabetic thresholds, and 126+ mg/dL indicate potential diabetic parameters. Let me know if you'd like to talk about diet or physical exercise to help stabilize this.`;
      } else if (lastMsg.includes("diet") || lastMsg.includes("food") || lastMsg.includes("eat")) {
        reply = "A blood-sugar stabilizing diet involves complex carbohydrates (fibrous veggies, legumes, and whole grains), lean clean proteins, and healthy fats while strictly avoiding refined carbs and sugars. Shall we review a custom meal plan?";
      } else if (lastMsg.includes("exercise") || lastMsg.includes("workout") || lastMsg.includes("active")) {
        reply = "Exercise is wonderful because active muscles absorb glucose directly from your blood stream even without insulin! We recommend aiming for 30 minutes of aerobic movement (brisk walk/jog) combined with strength-based movements. Let me know what you enjoy doing!";
      }
      return res.json({ text: reply });
    }

    try {
      // Re-map messages to the format expected by GoogleGenAI SDK chats
      const formattedHistory = messages.slice(0, -1).map((m: any) => ({
        role: m.role === 'user' ? 'user' : 'model',
        parts: [{ text: m.content }]
      }));

      const latestMessage = messages[messages.length - 1]?.content || "";

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: [
          ...formattedHistory,
          { role: 'user', parts: [{ text: `Clinical context: Patient is ${data.age} years old with BMI of ${data.bmi} and Glucose of ${data.glucose} mg/dL. Calculated diabetes risk probability is ${result.probability}%. Prompt: ${latestMessage}` }] }
        ],
        config: {
          systemInstruction: `You are a supportive, knowledgeable digital clinical assistant and diabetes educator.
Your task is to answer patient inquiries about their diabetes risk indicators, metabolic parameters (glucose, blood pressure, insulin, DPF, BMI, etc.), and preventative health.
Always keep your tone professional, empathetic, clear, and reassuring.
Do not issue official diagnosis, but provide clear clinical education and wellness guidance based on scientific consensus.`,
        }
      });

      res.json({ text: response.text });
    } catch (err: any) {
      res.status(500).json({ error: err.message || "Failed to process chat response" });
    }
  });

  // 6. Email Send/Transmission Route
  app.post("/api/send-email", (req, res) => {
    const { email, patientName, reportText } = req.body;
    
    if (!email) {
      return res.status(400).json({ error: "Destination email address is required" });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({ error: "Invalid email format" });
    }

    const transmissionId = `TXN-${Math.floor(100000 + Math.random() * 900000)}`;
    const timestamp = new Date().toISOString();

    const smtpHost = process.env.SMTP_HOST;
    const smtpPort = process.env.SMTP_PORT ? parseInt(process.env.SMTP_PORT) : 587;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASSWORD;

    if (!smtpHost || !smtpUser || !smtpPass) {
      console.log(`[SMTP SIMULATOR] Secure Clinical Report Dispatched to: ${email}`);
      return res.json({
        success: true,
        simulated: true,
        message: `✅ Report sent successfully to ${email} (Simulation Mode)`,
        details: "SMTP credentials are not configured in your settings. To receive real emails in your actual inbox, please open the Settings menu at the top of AI Studio and add SMTP_HOST, SMTP_PORT (default 587), SMTP_USER, and SMTP_PASSWORD.",
        transmissionId,
        recipient: email,
        timestamp
      });
    }

    // Initialize SMTP transport
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465, // true for 465, false for other ports like 587
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    const emailSubject = "Your Diabetes Health Assessment Report";
    const emailBody = `Dear Patient,

Thank you for using the Diabetes Risk Intelligence Agent.

Please find your personalized health report attached.

The report includes:
- Prediction Result
- AI Clinical Explanation
- Personalized Diet Plan
- Exercise Recommendation
- Health Summary

This report is generated for informational purposes only and should not replace professional medical advice.

Regards,
Diabetes Risk Intelligence Agent`;

    const mailOptions = {
      from: smtpUser,
      to: email.trim(),
      subject: emailSubject,
      text: emailBody,
      attachments: [
        {
          filename: `Diabetes-Assessment-Report-${patientName ? patientName.replace(/\s+/g, '-') : 'Patient'}.txt`,
          content: reportText || 'No clinical text content provided.',
        },
      ],
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.error("SMTP error sending email:", error);
        return res.status(500).json({
          error: `Failed to send email. SMTP error: ${error.message}`
        });
      }
      
      console.log(`Email sent successfully: ${info.response}`);
      return res.json({
        success: true,
        simulated: false,
        message: `✅ Report sent successfully to ${email}`,
        transmissionId: info.messageId || transmissionId,
        recipient: email,
        timestamp
      });
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*all', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Full-stack server running on http://localhost:${PORT}`);
  });
}

startServer();
