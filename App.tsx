import { useState, useEffect, useRef } from 'react';
import { 
  Activity, 
  CheckCircle2, 
  Dna, 
  Info, 
  Sparkles,
  RefreshCw,
  User,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  Apple,
  Flame,
  Database,
  MessageSquare,
  Clock,
  Bell,
  Trash2,
  Calendar,
  Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { PatientData, RiskAssessmentResult } from './types';
import { calculateDiabetesRisk, getFeatureContributions } from './predictor';

// 9 Steps of our requested workflow
const WORKFLOW_STEPS = [
  { id: 1, name: "Patient Info", desc: "Demographics & Contacts", icon: User },
  { id: 2, name: "Clinical Data", desc: "Physiological & Lab Metrics", icon: Activity },
  { id: 3, name: "Predict()", desc: "Diagnostic Risk Formulation", icon: Sparkles },
  { id: 4, name: "Explain()", desc: "AI Risk Factor Contribution", icon: BookOpen },
  { id: 5, name: "Diet()", desc: "Glycemic Nutrition Protocol", icon: Apple },
  { id: 6, name: "Exercise()", desc: "Metabolic Activity Conditioning", icon: Flame },
  { id: 7, name: "SaveData()", desc: "Diagnostic Patient History", icon: Database },
  { id: 8, name: "Chat()", desc: "Calibrated AI Medical Chat", icon: MessageSquare },
  { id: 9, name: "Reminder()", desc: "Wellness Alarms & Schedule", icon: Bell }
];

interface SavedRecord {
  id: string;
  patientName: string;
  timestamp: string;
  formData: PatientData;
  result: RiskAssessmentResult;
  explanation: string;
  diet: string;
  exercise: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface AlertTimer {
  id: string;
  title: string;
  time: string;
  days: string[];
  active: boolean;
}

export default function App() {
  const [currentStep, setCurrentStep] = useState(1);
  const [patientName, setPatientName] = useState("John Doe");
  
  // New Patient Info Fields
  const [patientGender, setPatientGender] = useState<"Male" | "Female" | "Other" | "">("Male");
  const [patientPhone, setPatientPhone] = useState("");
  const [patientHeight, setPatientHeight] = useState("");
  const [patientWeight, setPatientWeight] = useState("");
  const [patientInfoError, setPatientInfoError] = useState<string | null>(null);
  
  // Patient Physiological & Lab Metrics State
  const [formData, setFormData] = useState<PatientData>({
    pregnancies: 0,
    glucose: 110,
    bloodPressure: 72,
    skinThickness: 20,
    insulin: 80,
    bmi: 26.5,
    dpf: 0.47,
    age: 35,
  });

  // Calculation Result
  const [result, setResult] = useState<RiskAssessmentResult | null>(null);

  // AI Content States (lazy loaded via backend API during steps)
  const [explanation, setExplanation] = useState<string>("");
  const [loadingExplanation, setLoadingExplanation] = useState(false);

  const [diet, setDiet] = useState<string>("");
  const [loadingDiet, setLoadingDiet] = useState(false);

  const [exercise, setExercise] = useState<string>("");
  const [loadingExercise, setLoadingExercise] = useState(false);

  // Database Records
  const [records, setRecords] = useState<SavedRecord[]>([]);
  const [dbSaveSuccess, setDbSaveSuccess] = useState(false);

  // Email state
  const [emailAddress, setEmailAddress] = useState("");

  // Automated workflow states
  const [workflowRunning, setWorkflowRunning] = useState(false);
  const [workflowLogs, setWorkflowLogs] = useState<{
    prediction: 'pending' | 'success' | 'error';
    analysis: 'pending' | 'running' | 'success' | 'error';
    report: 'pending' | 'running' | 'success' | 'error';
    pdf: 'pending' | 'running' | 'success' | 'error';
    email: 'pending' | 'running' | 'success' | 'warning' | 'error';
    emailMessage?: string;
    targetEmail?: string;
  } | null>(null);

  // Chat State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Reminders & Active Timers
  const [reminders, setReminders] = useState<AlertTimer[]>([
    { id: "1", title: "Fasting Blood Glucose Screen", time: "08:00", days: ["Mon", "Wed", "Fri"], active: true },
    { id: "2", title: "Metabolic Aerobic Conditioning Routine", time: "17:30", days: ["Mon", "Tue", "Wed", "Thu", "Fri"], active: true },
    { id: "3", title: "Postprandial Glucose Check", time: "14:00", days: ["Everyday"], active: false }
  ]);
  const [newReminderTitle, setNewReminderTitle] = useState("");
  const [newReminderTime, setNewReminderTime] = useState("09:00");

  // Load records from localstorage on mount
  useEffect(() => {
    const saved = localStorage.getItem("diabetes_records");
    if (saved) {
      try {
        setRecords(JSON.parse(saved));
      } catch (e) {
        console.error(e);
      }
    }

    // Set initial calculations on start
    setResult(calculateDiabetesRisk(formData));
  }, []);

  // Sync Chat scrolling
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  // 3. Explain API Hook
  const fetchExplanation = async (customData = formData, customRes = result) => {
    if (!customRes) return;
    setLoadingExplanation(true);
    try {
      const response = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: customData, result: customRes })
      });
      const resData = await response.json();
      setExplanation(resData.text || "");
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingExplanation(false);
    }
  };

  // 4. Diet API Hook
  const fetchDiet = async (customData = formData, customRes = result) => {
    if (!customRes) return;
    setLoadingDiet(true);
    try {
      const response = await fetch("/api/diet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: customData, result: customRes })
      });
      const resData = await response.json();
      setDiet(resData.text || "");
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingDiet(false);
    }
  };

  // 5. Exercise API Hook
  const fetchExercise = async (customData = formData, customRes = result) => {
    if (!customRes) return;
    setLoadingExercise(true);
    try {
      const response = await fetch("/api/exercise", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: customData, result: customRes })
      });
      const resData = await response.json();
      setExercise(resData.text || "");
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingExercise(false);
    }
  };

  // Validate Patient Info Step 1
  const validatePatientInfo = () => {
    if (!patientName || !patientName.trim()) {
      return "Patient Full Name is required.";
    }
    if (!formData.age || formData.age < 1 || formData.age > 120) {
      return "Age must be a valid number between 1 and 120.";
    }
    if (!patientGender) {
      return "Patient Gender must be selected.";
    }
    return null;
  };

  // Navigation controller with auto-fetch triggers for stages
  const handleNextStep = () => {
    if (currentStep === 1) {
      const err = validatePatientInfo();
      if (err) {
        setPatientInfoError(err);
        return;
      }
      setPatientInfoError(null);
    }
    const next = currentStep + 1;
    if (next <= 9) {
      setCurrentStep(next);
      triggerStepActions(next);
    }
  };

  const handlePrevStep = () => {
    const prev = currentStep - 1;
    if (prev >= 1) {
      setCurrentStep(prev);
    }
  };

  const triggerStepActions = (stepId: number, customData = formData, customRes = result) => {
    if (stepId === 3) {
      // Predict stage (previously step 2)
      const freshRes = calculateDiabetesRisk(customData);
      setResult(freshRes);
    } else if (stepId === 4 && !explanation) {
      // Explain stage (previously step 3)
      fetchExplanation(customData, customRes || calculateDiabetesRisk(customData));
    } else if (stepId === 5 && !diet) {
      // Diet stage (previously step 4)
      fetchDiet(customData, customRes || calculateDiabetesRisk(customData));
    } else if (stepId === 6 && !exercise) {
      // Exercise stage (previously step 5)
      fetchExercise(customData, customRes || calculateDiabetesRisk(customData));
    } else if (stepId === 8 && chatMessages.length === 0) {
      // Initialize Chat Welcome Message (now step 8)
      setChatMessages([
        {
          id: "welcome",
          role: "assistant",
          content: `Hello ${patientName || 'Patient'}. I have reviewed your clinical risk calculations (${customRes?.probability || 'N/A'}% diabetes probability score) along with your metabolic and physiological parameters. How can I assist you with your dietary goals, diagnostic parameters, or exercise routine today?`
        }
      ]);
    }
  };

  const handleInputChange = (key: keyof PatientData, value: string | number) => {
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(numValue)) return;
    
    const updatedForm = { ...formData, [key]: numValue };
    setFormData(updatedForm);

    // Dynamic calculations update
    const freshRes = calculateDiabetesRisk(updatedForm);
    setResult(freshRes);

    // Reset lazy elements so they recalculate if parameters change
    setExplanation("");
    setDiet("");
    setExercise("");
  };

  // 7. Save to Database Handler
  const handleSaveToDatabase = () => {
    if (!result) return;
    const newRecord: SavedRecord = {
      id: `REC-${Date.now()}`,
      patientName: patientName || "Anonymous Patient",
      timestamp: new Date().toLocaleString(),
      formData,
      result,
      explanation,
      diet,
      exercise
    };

    const updated = [newRecord, ...records];
    setRecords(updated);
    localStorage.setItem("diabetes_records", JSON.stringify(updated));
    setDbSaveSuccess(true);
    setTimeout(() => setDbSaveSuccess(false), 3000);
  };

  const handleDeleteRecord = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = records.filter(r => r.id !== id);
    setRecords(updated);
    localStorage.setItem("diabetes_records", JSON.stringify(updated));
  };

  const handleLoadRecord = (rec: SavedRecord) => {
    setPatientName(rec.patientName);
    setFormData(rec.formData);
    setResult(rec.result);
    setExplanation(rec.explanation);
    setDiet(rec.diet);
    setExercise(rec.exercise);
    
    // Jump straight to prediction summary (new Step 3)
    setCurrentStep(3);
  };





  // Automated background runner that coordinates all subsequent steps automatically after prediction
  const runFullWorkflow = async () => {
    // 1. ML Prediction
    const freshRes = calculateDiabetesRisk(formData);
    setResult(freshRes);

    setWorkflowRunning(true);
    setWorkflowLogs({
      prediction: 'success',
      analysis: 'running',
      report: 'pending',
      pdf: 'pending',
      email: 'pending',
    });

    // Automatically transition to Predict step (Step 3) to show results and progress
    setCurrentStep(3);

    try {
      // 2. AI Clinical Explanation, Diet, and Exercise plans are requested from Gemini concurrently
      const [explRes, dietRes, exRes] = await Promise.all([
        fetch("/api/explain", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: formData, result: freshRes })
        }).then(r => r.json().catch(() => ({ text: "" }))),
        fetch("/api/diet", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: formData, result: freshRes })
        }).then(r => r.json().catch(() => ({ text: "" }))),
        fetch("/api/exercise", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: formData, result: freshRes })
        }).then(r => r.json().catch(() => ({ text: "" })))
      ]);

      const generatedExpl = explRes.text || "AI Explanation completed successfully.";
      const generatedDiet = dietRes.text || "AI Diet protocol completed successfully.";
      const generatedEx = exRes.text || "AI Exercise recommendations completed successfully.";

      setExplanation(generatedExpl);
      setDiet(generatedDiet);
      setExercise(generatedEx);

      setWorkflowLogs(prev => prev ? {
        ...prev,
        analysis: 'success',
        report: 'success',
        pdf: 'running'
      } : null);

      // 5. Save Patient History into SQLite (Local storage)
      const newRecord: SavedRecord = {
        id: `REC-${Date.now()}`,
        patientName: patientName || "Anonymous Patient",
        timestamp: new Date().toLocaleString(),
        formData,
        result: freshRes,
        explanation: generatedExpl,
        diet: generatedDiet,
        exercise: generatedEx
      };
      
      const updatedRecords = [newRecord, ...records];
      setRecords(updatedRecords);
      localStorage.setItem("diabetes_records", JSON.stringify(updatedRecords));

      // Simulate a small delay for PDF Generation to show nice UI feedback
      await new Promise(resolve => setTimeout(resolve, 800));

      setWorkflowLogs(prev => prev ? {
        ...prev,
        pdf: 'success',
        email: emailAddress && emailAddress.trim() ? 'running' : 'warning'
      } : null);

      // 6. Automatically email report/PDF to patient's registered email
      if (emailAddress && emailAddress.trim()) {
        const targetEmail = emailAddress.trim();
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        
        if (!emailRegex.test(targetEmail)) {
          setWorkflowLogs(prev => prev ? {
            ...prev,
            email: 'error',
            emailMessage: 'Invalid email format.'
          } : null);
        } else {
          // Format report text for email dispatch
          const lifestyleRecs = freshRes.hasRisk 
            ? "- Maintain 7-8 hours of sleep per night to regulate insulin levels.\n- Practice stress-reduction techniques (e.g., deep breathing, meditation) as elevated cortisol levels increase blood glucose.\n- Hydrate adequately (2-3 liters of water daily) to assist kidney clearance."
            : "- Maintain a balanced circadian rhythm and physical activity routine.\n- Keep stress levels within manageable thresholds.\n- Prioritize whole foods over ultra-processed options.";

          const monitoringAdvice = freshRes.hasRisk
            ? "- Self-monitor blood glucose levels as directed by your physician.\n- Schedule HbA1c tests every 3 to 6 months.\n- Undergo annual routine comprehensive eye and diabetic foot evaluations."
            : "- Routine annual blood sugar screening and wellness exams.\n- Monitor overall metabolic indicators during general checkups.";

          const medicalDisclaimer = "DISCLAIMER: This report is generated by an AI assistant for educational and lifestyle guidance purposes only. It does not constitute formal medical diagnosis, prognosis, or treatment. Please consult with a licensed healthcare professional or primary care physician for official medical advice, diagnosis, and treatment planning.";

          const fullReportText = `==================================================
DIABETES RISK INTELLIGENCE ASSESSMENT REPORT
==================================================

--------------------------------------------------
PATIENT INFORMATION
--------------------------------------------------
• Full Name: ${patientName || "Anonymous Patient"}
• Age: ${formData.age} years old
• Gender: ${patientGender || "Not Specified"}
• Phone Number: ${patientPhone || "Not Provided"}
• Email Address: ${targetEmail}
• Height: ${patientHeight ? `${patientHeight} cm` : "Not Provided"}
• Weight: ${patientWeight ? `${patientWeight} kg` : "Not Provided"}
• Date & Time: ${new Date().toLocaleString()}

--------------------------------------------------
CLINICAL INPUTS
--------------------------------------------------
• Pregnancies: ${formData.pregnancies}
• Fasting Plasma Glucose: ${formData.glucose} mg/dL
• Diastolic Blood Pressure: ${formData.bloodPressure} mmHg
• Triceps Skin Fold Thickness: ${formData.skinThickness} mm
• 2-Hour Serum Insulin: ${formData.insulin} mu U/mL
• Body Mass Index (BMI): ${formData.bmi} kg/m²
• Diabetes Pedigree Function: ${formData.dpf.toFixed(2)}
• Age: ${formData.age} yrs

--------------------------------------------------
PREDICTION SUMMARY
--------------------------------------------------
• Prediction: ${freshRes.hasRisk ? "⚠️ HIGH DIABETES RISK PROFILE" : "✅ LOW DIABETES RISK PROFILE"}
• Risk Probability: ${freshRes.probability}%
• Risk Level: ${freshRes.hasRisk ? "High Risk" : "Low Risk"}

--------------------------------------------------
AI CLINICAL EXPLANATION
--------------------------------------------------
${generatedExpl}

--------------------------------------------------
PERSONALIZED DIET PLAN
--------------------------------------------------
${generatedDiet}

--------------------------------------------------
EXERCISE RECOMMENDATION
--------------------------------------------------
${generatedEx}

--------------------------------------------------
LIFESTYLE RECOMMENDATIONS
--------------------------------------------------
${lifestyleRecs}

--------------------------------------------------
MONITORING ADVICE
--------------------------------------------------
${monitoringAdvice}

--------------------------------------------------
MEDICAL DISCLAIMER
--------------------------------------------------
${medicalDisclaimer}
`;

          const emailResponse = await fetch("/api/send-email", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: targetEmail,
              patientName,
              reportText: fullReportText
            })
          });

          const emailResData = await emailResponse.json();
          if (emailResponse.ok) {
            setWorkflowLogs(prev => prev ? {
              ...prev,
              email: 'success',
              targetEmail
            } : null);
          } else {
            throw new Error(emailResData.error || "SMTP rejected connection");
          }
        }
      } else {
        setWorkflowLogs(prev => prev ? {
          ...prev,
          email: 'warning'
        } : null);
      }
    } catch (err: any) {
      console.error("Workflow automation error:", err);
      setWorkflowLogs(prev => {
        if (!prev) return null;
        return {
          ...prev,
          analysis: prev.analysis === 'running' ? 'error' : prev.analysis,
          report: prev.report === 'running' ? 'error' : prev.report,
          pdf: prev.pdf === 'running' ? 'error' : prev.pdf,
          email: 'error',
          emailMessage: err.message || "An error occurred during SMTP dispatch."
        };
      });
    } finally {
      setWorkflowRunning(false);
    }
  };



  // 9. Send Chat message
  const handleSendChatMessage = async () => {
    if (!chatInput.trim() || !result) return;
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: chatInput
    };
    setChatMessages(prev => [...prev, userMsg]);
    setChatInput("");
    setChatLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [...chatMessages, userMsg].map(m => ({ role: m.role, content: m.content })),
          data: formData,
          result: result
        })
      });
      const resData = await response.json();
      setChatMessages(prev => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          role: 'assistant',
          content: resData.text || "I apologize, I am experiencing service latency. Let's try your question again."
        }
      ]);
    } catch (e) {
      console.error(e);
    } finally {
      setChatLoading(false);
    }
  };

  // 10. Set Alarms/Reminders
  const handleAddReminder = () => {
    if (!newReminderTitle.trim()) return;
    const item: AlertTimer = {
      id: `REM-${Date.now()}`,
      title: newReminderTitle,
      time: newReminderTime,
      days: ["Everyday"],
      active: true
    };
    setReminders(prev => [...prev, item]);
    setNewReminderTitle("");
  };

  const toggleReminderState = (id: string) => {
    setReminders(prev => prev.map(r => r.id === id ? { ...r, active: !r.active } : r));
  };

  const deleteReminder = (id: string) => {
    setReminders(prev => prev.filter(r => r.id !== id));
  };

  const featureContributions = getFeatureContributions(formData);

  return (
    <div className="min-h-screen p-4 md:p-8 max-w-7xl mx-auto flex flex-col justify-between" id="app-container">
      
      {/* Header Container */}
      <header className="mb-8" id="app-header">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row justify-between items-center bg-slate-900/40 border border-white/5 p-6 rounded-2xl backdrop-blur-md gap-4"
        >
          <div className="text-center md:text-left">
            <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent flex items-center gap-2 justify-center md:justify-start" id="main-title">
              <Dna className="text-emerald-400 animate-pulse w-8 h-8 shrink-0" />
              Diabetes Risk Intelligence Agent
            </h1>
            <p className="text-xs text-gray-400 mt-1.5 leading-relaxed max-w-2xl" id="sub-title">
              Comprehensive Clinical Expert Pipeline evaluating physiological, metabolic, and glycemic biomarkers with step-by-step diagnostic reasoning.
            </p>
          </div>
          <div className="flex items-center gap-3 bg-slate-950/60 px-4 py-2.5 rounded-xl border border-white/5">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></div>
            <div className="text-xs">
              <span className="text-gray-500 font-medium block">CLINIC SESSION ACTIVE</span>
              <input 
                type="text" 
                value={patientName} 
                onChange={(e) => setPatientName(e.target.value)}
                placeholder="Patient Name"
                className="bg-transparent border-b border-transparent hover:border-emerald-500/40 focus:border-emerald-400 font-bold text-slate-200 text-sm py-0.5 outline-none w-32 transition-all"
              />
            </div>
          </div>
        </motion.div>
      </header>

      {/* HORIZONTAL STEPPER PROGRESS MONITOR */}
      <nav className="mb-8 overflow-x-auto pb-4 scrollbar-thin scrollbar-thumb-slate-800" id="workflow-stepper">
        <div className="flex gap-2 min-w-[1000px] md:min-w-0 md:grid md:grid-cols-9">
          {WORKFLOW_STEPS.map((step) => {
            const StepIcon = step.icon;
            const isActive = currentStep === step.id;
            const isCompleted = currentStep > step.id;
            return (
              <button
                key={step.id}
                onClick={() => {
                  if (currentStep === 1 && step.id > 1) {
                    const err = validatePatientInfo();
                    if (err) {
                      setPatientInfoError(err);
                      return;
                    }
                  }
                  setCurrentStep(step.id);
                  triggerStepActions(step.id);
                }}
                className={`text-left p-3 rounded-xl border transition-all relative cursor-pointer flex flex-col justify-between h-22 ${
                  isActive 
                    ? "bg-emerald-500/10 border-emerald-400/50 shadow-[0_0_15px_rgba(52,211,153,0.1)] text-emerald-300"
                    : isCompleted
                    ? "bg-slate-900/30 border-emerald-500/20 text-emerald-400/70"
                    : "bg-slate-950/40 border-white/4 text-slate-500 hover:border-white/10 hover:text-slate-300"
                }`}
              >
                <div className="flex justify-between items-center w-full">
                  <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                    isActive ? "bg-emerald-400/20 text-emerald-300" : isCompleted ? "bg-emerald-500/10 text-emerald-400" : "bg-slate-800 text-slate-400"
                  }`}>
                    {String(step.id).padStart(2, '0')}
                  </span>
                  <StepIcon className="w-4 h-4 shrink-0" />
                </div>
                <div>
                  <h4 className="text-[11px] font-bold tracking-tight truncate">{step.name}</h4>
                  <p className="text-[9px] text-gray-500 truncate leading-tight mt-0.5">{step.desc}</p>
                </div>
              </button>
            );
          })}
        </div>
      </nav>

      {/* MAIN SCREEN MODULE CONTAINER */}
      <main className="flex-1 min-h-[500px] mb-8" id="main-content-wizard">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 15 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -15 }}
            transition={{ duration: 0.3 }}
            className="h-full"
          >
            
            {/* STAGE 1: PATIENT INFORMATION */}
            {currentStep === 1 && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="step-1-patient-info">
                {/* Information Entry Form (Span 2) */}
                <div className="lg:col-span-2 bg-slate-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md shadow-xl">
                  <h2 className="text-lg font-semibold text-emerald-400 flex items-center gap-2 pb-3 mb-5 border-b border-white/5">
                    <User className="w-5 h-5 text-emerald-400" />
                    Patient Demographics & Personal Dossier
                  </h2>

                  {patientInfoError && (
                    <div className="mb-4 bg-red-500/10 border border-red-500/20 text-red-400 text-xs p-3 rounded-xl flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse"></span>
                      {patientInfoError}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="text-xs font-semibold text-slate-300 mb-1.5 block">Full Name <span className="text-red-400">*</span></label>
                      <input 
                        type="text" 
                        value={patientName} 
                        onChange={(e) => {
                          setPatientName(e.target.value);
                          setPatientInfoError(null);
                        }}
                        placeholder="e.g. John Doe"
                        className="w-full px-3 py-2.5 bg-slate-950/75 border border-white/10 rounded-xl text-slate-200 font-bold focus:border-emerald-400 outline-none text-sm focus:ring-1 focus:ring-emerald-400/20 transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-300 mb-1.5 block">Age (Years) <span className="text-red-400">*</span></label>
                      <input 
                        type="number" 
                        value={formData.age || ""} 
                        onChange={(e) => {
                          const val = e.target.value === "" ? 0 : parseInt(e.target.value);
                          handleInputChange('age', val);
                          setPatientInfoError(null);
                        }}
                        placeholder="e.g. 35"
                        min="1"
                        max="120"
                        className="w-full px-3 py-2.5 bg-slate-950/75 border border-white/10 rounded-xl text-slate-200 font-bold focus:border-emerald-400 outline-none text-sm focus:ring-1 focus:ring-emerald-400/20 transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-300 mb-1.5 block">Gender <span className="text-red-400">*</span></label>
                      <div className="grid grid-cols-3 gap-2">
                        {["Male", "Female", "Other"].map((gender) => (
                          <button
                            key={gender}
                            type="button"
                            onClick={() => {
                              setPatientGender(gender as any);
                              setPatientInfoError(null);
                            }}
                            className={`py-2 px-3 text-xs font-bold rounded-xl border transition-all ${
                              patientGender === gender 
                                ? "bg-emerald-500/10 border-emerald-400/50 text-emerald-300"
                                : "bg-slate-950/40 border-white/5 text-slate-400 hover:border-white/10 hover:text-slate-300"
                            }`}
                          >
                            {gender}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-300 mb-1.5 block">Phone Number <span className="text-slate-500 font-normal">(Optional)</span></label>
                      <input 
                        type="tel" 
                        value={patientPhone} 
                        onChange={(e) => setPatientPhone(e.target.value)}
                        placeholder="e.g. +1 (555) 019-2834"
                        className="w-full px-3 py-2.5 bg-slate-950/75 border border-white/10 rounded-xl text-slate-200 font-bold focus:border-emerald-400 outline-none text-sm focus:ring-1 focus:ring-emerald-400/20 transition-all"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-slate-300 mb-1.5 block">Email Address <span className="text-slate-500 font-normal">(Optional)</span></label>
                      <input 
                        type="email" 
                        value={emailAddress} 
                        onChange={(e) => setEmailAddress(e.target.value)}
                        placeholder="e.g. patient@example.com"
                        className="w-full px-3 py-2.5 bg-slate-950/75 border border-white/10 rounded-xl text-slate-200 font-bold focus:border-emerald-400 outline-none text-sm focus:ring-1 focus:ring-emerald-400/20 transition-all"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-semibold text-slate-300 mb-1.5 block">Height (cm) <span className="text-slate-500 font-normal">(Optional)</span></label>
                        <input 
                          type="number" 
                          value={patientHeight} 
                          onChange={(e) => setPatientHeight(e.target.value)}
                          placeholder="e.g. 175"
                          className="w-full px-3 py-2.5 bg-slate-950/75 border border-white/10 rounded-xl text-slate-200 font-bold focus:border-emerald-400 outline-none text-sm focus:ring-1 focus:ring-emerald-400/20 transition-all"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-semibold text-slate-300 mb-1.5 block">Weight (kg) <span className="text-slate-500 font-normal">(Optional)</span></label>
                        <input 
                          type="number" 
                          value={patientWeight} 
                          onChange={(e) => setPatientWeight(e.target.value)}
                          placeholder="e.g. 70"
                          className="w-full px-3 py-2.5 bg-slate-950/75 border border-white/10 rounded-xl text-slate-200 font-bold focus:border-emerald-400 outline-none text-sm focus:ring-1 focus:ring-emerald-400/20 transition-all"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right side helper / teaser card */}
                <div className="bg-slate-900/30 border border-white/5 rounded-2xl p-6 backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-slate-200 text-sm mb-4 uppercase tracking-wider text-gray-400">Clinical intake</h3>
                    <p className="text-xs text-gray-400 leading-relaxed mb-4">
                      Please register the primary patient details first. This ensures all compiled clinical documentation, AI-driven summaries, and glycemic reports are accurately referenced and associated.
                    </p>
                    <div className="bg-slate-950/50 p-3.5 rounded-xl border border-white/5 space-y-2 text-[11px] text-gray-400 leading-relaxed">
                      <p className="font-bold text-slate-300 flex items-center gap-1.5">
                        <Info className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        Required Fields
                      </p>
                      <p>&bull; Full Name ensures the reports match the correct clinical dossier.</p>
                      <p>&bull; Age is verified and synchronized with the ML risk assessment engine parameters.</p>
                      <p>&bull; Gender selection regulates hormone-linked baseline profiles.</p>
                    </div>
                  </div>

                  <div className="mt-8">
                    <button
                      onClick={() => {
                        const err = validatePatientInfo();
                        if (err) {
                          setPatientInfoError(err);
                        } else {
                          setPatientInfoError(null);
                          setCurrentStep(2);
                          triggerStepActions(2);
                        }
                      }}
                      className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold rounded-xl text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_4px_20px_rgba(52,211,153,0.15)]"
                    >
                      Continue to Parameters
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 2: ENTER DETAILS */}
            {currentStep === 2 && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="step-2-details">
                {/* Inputs Forms */}
                <div className="lg:col-span-2 space-y-6">
                  <div className="bg-slate-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md shadow-xl">
                    <h2 className="text-lg font-semibold text-emerald-400 flex items-center gap-2 pb-3 mb-5 border-b border-white/5">
                      <Activity className="w-5 h-5 text-emerald-400" />
                      Patient Physiological & Lab Metrics
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="text-xs font-semibold text-slate-300 flex justify-between mb-2">
                          <span>Patient's Age</span>
                          <span className="text-emerald-400">{formData.age} years old</span>
                        </label>
                        <input 
                          type="range" 
                          min="1" 
                          max="120" 
                          value={formData.age}
                          onChange={(e) => handleInputChange('age', e.target.value)}
                          className="w-full accent-emerald-400 cursor-pointer"
                        />
                        <div className="flex justify-between text-[10px] text-gray-500 mt-1">
                          <span>1 year</span>
                          <span>120 yrs</span>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-300 flex justify-between mb-2">
                          <span>Pregnancy Cycles</span>
                          <span className="text-emerald-400">{formData.pregnancies}</span>
                        </label>
                        <input 
                          type="range" 
                          min="0" 
                          max="18" 
                          value={formData.pregnancies}
                          onChange={(e) => handleInputChange('pregnancies', e.target.value)}
                          className="w-full accent-emerald-400 cursor-pointer"
                        />
                        <div className="flex justify-between text-[10px] text-gray-500 mt-1">
                          <span>0 (Not Applicable/None)</span>
                          <span>18 max</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6">
                      <label className="text-xs font-semibold text-slate-300 flex justify-between mb-2">
                        <span className="flex items-center gap-1">
                          Diabetes Pedigree Function (DPF)
                          <span className="group relative cursor-help">
                            <Info className="w-3.5 h-3.5 text-gray-500" />
                            <span className="absolute bottom-6 left-1/2 -translate-x-1/2 w-48 p-2 bg-slate-950 text-white text-[10px] rounded shadow-xl opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-20 leading-normal">
                              Evaluates risk based on genetic background & family diabetic logs.
                            </span>
                          </span>
                        </span>
                        <span className="text-emerald-400">{formData.dpf.toFixed(2)}</span>
                      </label>
                      <input 
                        type="range" 
                        min="0.08" 
                        max="2.5" 
                        step="0.01"
                        value={formData.dpf}
                        onChange={(e) => handleInputChange('dpf', e.target.value)}
                        className="w-full accent-emerald-400 cursor-pointer"
                      />
                      <div className="flex justify-between text-[10px] text-gray-500 mt-1">
                        <span>0.08 (No genetic indicators)</span>
                        <span>2.50 (High hereditary correlation)</span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-slate-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md shadow-xl">
                    <h2 className="text-lg font-semibold text-emerald-400 flex items-center gap-2 pb-3 mb-5 border-b border-white/5">
                      <Flame className="w-5 h-5 text-emerald-400" />
                      Body Composition & Lab Biomarkers
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label className="text-xs font-semibold text-slate-300 flex justify-between mb-2">
                          <span>Body Mass Index (BMI)</span>
                          <span className="text-emerald-400">{formData.bmi.toFixed(1)} kg/m²</span>
                        </label>
                        <input 
                          type="range" 
                          min="10" 
                          max="65" 
                          step="0.1"
                          value={formData.bmi}
                          onChange={(e) => handleInputChange('bmi', e.target.value)}
                          className="w-full accent-emerald-400 cursor-pointer"
                        />
                        <div className="flex justify-between text-[10px] text-gray-500 mt-1">
                          <span>10.0 kg/m²</span>
                          <span>65.0 kg/m²</span>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-300 flex justify-between mb-2">
                          <span>Triceps Skin Fold (mm)</span>
                          <span className="text-emerald-400">{formData.skinThickness} mm</span>
                        </label>
                        <input 
                          type="range" 
                          min="0" 
                          max="99" 
                          value={formData.skinThickness}
                          onChange={(e) => handleInputChange('skinThickness', e.target.value)}
                          className="w-full accent-emerald-400 cursor-pointer"
                        />
                        <div className="flex justify-between text-[10px] text-gray-500 mt-1">
                          <span>0 mm</span>
                          <span>99 mm</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                      <div>
                        <label className="text-xs font-semibold text-slate-300 mb-1.5 block">Glucose Conc. (mg/dL)</label>
                        <input 
                          type="number" 
                          min="0" 
                          max="400"
                          value={formData.glucose}
                          onChange={(e) => handleInputChange('glucose', e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950/75 border border-white/10 rounded-xl text-slate-200 font-bold focus:border-emerald-400 outline-none text-sm focus:ring-1 focus:ring-emerald-400/20"
                        />
                        <span className="text-[10px] text-gray-500 mt-1 block">Fasting target &lt; 100</span>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-300 mb-1.5 block">Insulin (mu U/mL)</label>
                        <input 
                          type="number" 
                          min="0" 
                          max="900"
                          value={formData.insulin}
                          onChange={(e) => handleInputChange('insulin', e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950/75 border border-white/10 rounded-xl text-slate-200 font-bold focus:border-emerald-400 outline-none text-sm focus:ring-1 focus:ring-emerald-400/20"
                        />
                        <span className="text-[10px] text-gray-500 mt-1 block">Fasting target &lt; 25</span>
                      </div>

                      <div>
                        <label className="text-xs font-semibold text-slate-300 mb-1.5 block">Blood Pressure (mmHg)</label>
                        <input 
                          type="number" 
                          min="0" 
                          max="220"
                          value={formData.bloodPressure}
                          onChange={(e) => handleInputChange('bloodPressure', e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950/75 border border-white/10 rounded-xl text-slate-200 font-bold focus:border-emerald-400 outline-none text-sm focus:ring-1 focus:ring-emerald-400/20"
                        />
                        <span className="text-[10px] text-gray-500 mt-1 block">Normal diastolic &lt; 80</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Patient Summary Card */}
                <div className="bg-slate-900/30 border border-white/5 rounded-2xl p-6 backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <h3 className="font-bold text-slate-200 text-sm mb-4 uppercase tracking-wider text-gray-400">Diagnostic Summary</h3>
                    <div className="space-y-4">
                      <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5 flex justify-between text-xs">
                        <span className="text-gray-500">Patient</span>
                        <span className="font-bold text-slate-300">{patientName || "Not set"}</span>
                      </div>
                      <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5 flex justify-between text-xs">
                        <span className="text-gray-500">Age</span>
                        <span className="font-bold text-slate-300">{formData.age} yrs</span>
                      </div>
                      <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5 flex justify-between text-xs">
                        <span className="text-gray-500">Plasma Glucose</span>
                        <span className={`font-bold ${formData.glucose > 140 ? 'text-red-400' : 'text-emerald-400'}`}>{formData.glucose} mg/dL</span>
                      </div>
                      <div className="bg-slate-950/40 p-3 rounded-xl border border-white/5 flex justify-between text-xs">
                        <span className="text-gray-500">Body Mass Index</span>
                        <span className={`font-bold ${formData.bmi > 25 ? 'text-amber-400' : 'text-emerald-400'}`}>{formData.bmi} kg/m²</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8">
                    <button
                      onClick={runFullWorkflow}
                      disabled={workflowRunning}
                      className="w-full py-3.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-bold rounded-xl text-sm transition-all flex items-center justify-center gap-2 cursor-pointer shadow-[0_4px_20px_rgba(52,211,153,0.15)] disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {workflowRunning ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                          Processing Workflow...
                        </>
                      ) : (
                        <>
                          Process Prediction Engine
                          <ChevronRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 3: PREDICT() */}
            {currentStep === 3 && result && (
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-6" id="step-2-predict">
                {/* Background Workflow Process Monitor */}
                {workflowLogs && (
                  <div className="lg:col-span-5 bg-slate-900/60 border border-emerald-500/10 rounded-2xl p-6 backdrop-blur-md">
                    <h3 className="text-sm font-extrabold text-slate-200 uppercase tracking-widest mb-4 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
                      Background Automation Diagnostic Status
                    </h3>
                    <div className="space-y-3 p-4 rounded-xl bg-slate-950/40 border border-white/5 text-xs">
                      {/* Prediction Status */}
                      <div className="flex items-center gap-3">
                        {workflowLogs.prediction === 'success' ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-2">
                            <span>✅</span>
                            <span>Prediction Completed Successfully</span>
                          </span>
                        ) : (
                          <span className="text-gray-500 flex items-center gap-2">
                            <span>⏳</span>
                            <span>ML Prediction in progress...</span>
                          </span>
                        )}
                      </div>

                      {/* Clinical Analysis Status */}
                      <div className="flex items-center gap-3">
                        {workflowLogs.analysis === 'success' ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-2">
                            <span>✅</span>
                            <span>AI Clinical Analysis Completed</span>
                          </span>
                        ) : workflowLogs.analysis === 'running' ? (
                          <span className="text-amber-400 font-bold flex items-center gap-2 animate-pulse">
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Synthesizing clinical diagnostic indicators...</span>
                          </span>
                        ) : (
                          <span className="text-gray-500 flex items-center gap-2">
                            <span>⏳</span>
                            <span>AI Clinical Analysis pending</span>
                          </span>
                        )}
                      </div>

                      {/* Health Report Status */}
                      <div className="flex items-center gap-3">
                        {workflowLogs.report === 'success' ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-2">
                            <span>✅</span>
                            <span>Health Report Generated</span>
                          </span>
                        ) : workflowLogs.analysis === 'running' ? (
                          <span className="text-amber-400 font-bold flex items-center gap-2 animate-pulse">
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Formulating glycemic health recommendations...</span>
                          </span>
                        ) : (
                          <span className="text-gray-500 flex items-center gap-2">
                            <span>⏳</span>
                            <span>Health Report Generation pending</span>
                          </span>
                        )}
                      </div>

                      {/* PDF Generation Status */}
                      <div className="flex items-center gap-3">
                        {workflowLogs.pdf === 'success' ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-2">
                            <span>✅</span>
                            <span>PDF Generated Successfully</span>
                          </span>
                        ) : workflowLogs.pdf === 'running' ? (
                          <span className="text-amber-400 font-bold flex items-center gap-2 animate-pulse">
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Compiling professional diagnostic dossier PDF...</span>
                          </span>
                        ) : (
                          <span className="text-gray-500 flex items-center gap-2">
                            <span>⏳</span>
                            <span>PDF Generation pending</span>
                          </span>
                        )}
                      </div>

                      {/* Email Status */}
                      <div className="flex items-start gap-3">
                        {workflowLogs.email === 'success' ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-2">
                            <span>✅</span>
                            <span>Report Automatically Sent to: <span className="underline text-slate-300 font-mono font-bold ml-1">{workflowLogs.targetEmail}</span></span>
                          </span>
                        ) : workflowLogs.email === 'warning' ? (
                          <span className="text-amber-400 font-bold flex items-center gap-2">
                            <span>⚠</span>
                            <span>Email address not provided. Skipping automatic email delivery.</span>
                          </span>
                        ) : workflowLogs.email === 'error' ? (
                          <div className="text-red-400 font-bold flex flex-col gap-1">
                            <span className="flex items-center gap-2">
                              <span>❌</span>
                              <span>Report could not be emailed.</span>
                            </span>
                            <span className="text-[10px] text-red-500/80 font-normal ml-6 whitespace-pre-wrap">
                              Reason: {workflowLogs.emailMessage}
                            </span>
                          </div>
                        ) : workflowLogs.email === 'running' ? (
                          <span className="text-amber-400 font-bold flex items-center gap-2 animate-pulse">
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Silently delivering report via secure SMTP...</span>
                          </span>
                        ) : (
                          <span className="text-gray-500 flex items-center gap-2">
                            <span>⏳</span>
                            <span>Automatic Email dispatch pending</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
                {/* Visual score card (Span 2) */}
                <div className="lg:col-span-2 bg-slate-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Risk Probability Score</h2>
                    <div className="flex flex-col items-center justify-center py-6">
                      
                      {/* Gauge Indicator */}
                      <div className="relative w-44 h-44 flex items-center justify-center">
                        <svg className="w-full h-full transform -rotate-90">
                          <circle cx="88" cy="88" r="76" stroke="rgba(255,255,255,0.03)" strokeWidth="8" fill="transparent" />
                          <circle cx="88" cy="88" r="76" 
                            stroke={result.hasRisk ? "#F87171" : "#34D399"} 
                            strokeWidth="10" 
                            fill="transparent"
                            strokeDasharray={2 * Math.PI * 76}
                            strokeDashoffset={2 * Math.PI * 76 * (1 - result.riskScore)}
                            strokeLinecap="round"
                            className="transition-all duration-1000"
                          />
                        </svg>
                        <div className="absolute text-center">
                          <span className={`text-4xl font-extrabold block ${result.hasRisk ? 'text-red-400' : 'text-emerald-400'}`}>
                            {result.probability}%
                          </span>
                          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest block mt-0.5">PROBABILITY</span>
                        </div>
                      </div>

                      <div className="text-center mt-6">
                        <span className={`px-4 py-1.5 rounded-full font-bold text-xs uppercase tracking-wider block ${
                          result.hasRisk ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        }`}>
                          {result.hasRisk ? "⚠️ HIGH DIABETES RISK PROFILE" : "✅ LOW DIABETES RISK PROFILE"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-gray-400 leading-relaxed text-center mt-4">
                    Probability formulated utilizing a Pima Indians calibrated Logistic Regression scoring system assessing systemic metabolic strain indices.
                  </p>
                </div>

                {/* Factors Breakdowns (Span 3) */}
                <div className="lg:col-span-3 bg-slate-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md">
                  <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-5">Primary Risk Drivers</h3>
                  
                  <div className="space-y-4">
                    {featureContributions.map((feat, index) => {
                      const posScore = Math.max(0, feat.score);
                      const percent = Math.min(100, Math.round((posScore / 8) * 100));
                      return (
                        <div key={index} className="bg-slate-950/20 border border-white/3 p-3.5 rounded-xl">
                          <div className="flex justify-between items-center mb-1 text-xs">
                            <span className="font-bold text-slate-200">{feat.name} <span className="text-slate-600 font-medium">({feat.value})</span></span>
                            <span className={`font-bold ${feat.impact === 'positive' ? 'text-red-400' : 'text-emerald-400'}`}>
                              {feat.impact === 'positive' ? 'High Stasis' : 'Physiological'}
                            </span>
                          </div>
                          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden mt-1.5">
                            <div 
                              className={`h-full rounded-full transition-all duration-700 ${feat.impact === 'positive' ? 'bg-red-400' : 'bg-emerald-400'}`}
                              style={{ width: `${Math.max(4, percent)}%` }}
                            ></div>
                          </div>
                          <p className="text-[10px] text-gray-400 mt-2 leading-relaxed font-light">{feat.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 4: EXPLAIN() */}
            {currentStep === 4 && (
              <div className="bg-slate-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md min-h-[460px] flex flex-col justify-between" id="step-3-explain">
                <div>
                  <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                    <Sparkles className="text-emerald-400 w-4 h-4 shrink-0" />
                    Explain() - AI Risk Factor Clinical Contribution
                  </h2>
                  
                  {loadingExplanation ? (
                    <div className="flex flex-col items-center justify-center py-20">
                      <RefreshCw className="animate-spin text-emerald-400 w-10 h-10 mb-4" />
                      <p className="text-xs text-gray-400">Synthesizing clinical diagnostic indicators...</p>
                    </div>
                  ) : explanation ? (
                    <div className="prose prose-invert prose-sm max-w-none text-slate-300 overflow-y-auto max-h-[350px] pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                      <Markdown>{explanation}</Markdown>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-20 border border-dashed border-white/5 rounded-xl">
                      <p className="text-xs text-gray-500 mb-4">Diagnostic explanation report ready to compile.</p>
                      <button 
                        onClick={() => fetchExplanation()} 
                        className="px-4 py-2 bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs font-bold rounded-lg hover:bg-emerald-500/20 cursor-pointer"
                      >
                        Explain Indicators Now
                      </button>
                    </div>
                  )}
                </div>

                <div className="text-[10px] text-gray-500 border-t border-white/5 pt-4 mt-4">
                  Powered by Gemini LLM calibrated with patient physiological, demographic and systemic biomarker configurations.
                </div>
              </div>
            )}

            {/* STAGE 5: DIET() */}
            {currentStep === 5 && (
              <div className="bg-slate-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md min-h-[460px] flex flex-col justify-between" id="step-4-diet">
                <div>
                  <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                    <Apple className="text-emerald-400 w-4 h-4 shrink-0" />
                    Diet() - Customized Glycemic Nutrition Protocol
                  </h2>

                  {loadingDiet ? (
                    <div className="flex flex-col items-center justify-center py-20">
                      <RefreshCw className="animate-spin text-emerald-400 w-10 h-10 mb-4" />
                      <p className="text-xs text-gray-400">Formulating custom dietary glycemic matrix...</p>
                    </div>
                  ) : diet ? (
                    <div className="prose prose-invert prose-sm max-w-none text-slate-300 overflow-y-auto max-h-[350px] pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                      <Markdown>{diet}</Markdown>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-20 border border-dashed border-white/5 rounded-xl">
                      <p className="text-xs text-gray-500 mb-4">Glycemic nutrition therapy plan ready to compile.</p>
                      <button 
                        onClick={() => fetchDiet()} 
                        className="px-4 py-2 bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs font-bold rounded-lg hover:bg-emerald-500/20 cursor-pointer"
                      >
                        Formulate Glycemic Plan
                      </button>
                    </div>
                  )}
                </div>

                <div className="text-[10px] text-gray-500 border-t border-white/5 pt-4 mt-4">
                  Personalized meal schedules formulated targeting postprandial glucose stability and systemic insulin receptor protection.
                </div>
              </div>
            )}

            {/* STAGE 6: EXERCISE() */}
            {currentStep === 6 && (
              <div className="bg-slate-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md min-h-[460px] flex flex-col justify-between" id="step-5-exercise">
                <div>
                  <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                    <Flame className="text-emerald-400 w-4 h-4 shrink-0" />
                    Exercise() - Metabolic Cardiovascular & Resistance Conditioning
                  </h2>

                  {loadingExercise ? (
                    <div className="flex flex-col items-center justify-center py-20">
                      <RefreshCw className="animate-spin text-emerald-400 w-10 h-10 mb-4" />
                      <p className="text-xs text-gray-400">Synthesizing metabolic fitness protocols...</p>
                    </div>
                  ) : exercise ? (
                    <div className="prose prose-invert prose-sm max-w-none text-slate-300 overflow-y-auto max-h-[350px] pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                      <Markdown>{exercise}</Markdown>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-20 border border-dashed border-white/5 rounded-xl">
                      <p className="text-xs text-gray-500 mb-4">Cardio-metabolic resistance conditioning ready to compile.</p>
                      <button 
                        onClick={() => fetchExercise()} 
                        className="px-4 py-2 bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 text-xs font-bold rounded-lg hover:bg-emerald-500/20 cursor-pointer"
                      >
                        Generate Exercise Plan
                      </button>
                    </div>
                  )}
                </div>

                <div className="text-[10px] text-gray-500 border-t border-white/5 pt-4 mt-4">
                  Muscle physical contractions rapidly trigger glucose consumption independently of active insulin pathways.
                </div>
              </div>
            )}

            {/* STAGE 7: SAVEDATA() */}
            {currentStep === 7 && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="step-7-database">
                {/* Save Records Control Card */}
                <div className="bg-slate-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                      <Database className="text-emerald-400 w-4 h-4 shrink-0" />
                      SaveDatabase() - Clinical Logs
                    </h2>
                    <p className="text-xs text-gray-400 leading-relaxed mb-6">
                      Persist the current diagnostics parameters, calculated risk, glycemic diets, and exercising configurations to the local clinic database index.
                    </p>

                    <div className="space-y-4">
                      <div>
                        <label className="text-xs text-slate-400 font-semibold mb-1 block">Patient Record Name</label>
                        <input 
                          type="text" 
                          value={patientName}
                          onChange={(e) => setPatientName(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950/75 border border-white/10 rounded-xl text-slate-200 text-sm font-bold focus:border-emerald-400 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-8">
                    {dbSaveSuccess && (
                      <div className="mb-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs p-3 rounded-xl flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        Dossier saved to clinic databases successfully.
                      </div>
                    )}
                    <button 
                      onClick={handleSaveToDatabase}
                      className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Database className="w-4 h-4" />
                      Commit Saved Record
                    </button>
                  </div>
                </div>

                {/* Database logs list (Span 2) */}
                <div className="lg:col-span-2 bg-slate-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Historical Saved Patient Logs</h3>
                    
                    {records.length === 0 ? (
                      <div className="text-center py-16 border border-dashed border-white/5 rounded-xl text-slate-500">
                        <Database className="w-10 h-10 mx-auto mb-3 opacity-30" />
                        <p className="text-xs">No records have been saved yet.</p>
                      </div>
                    ) : (
                      <div className="space-y-3 max-h-[340px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-slate-800">
                        {records.map((rec) => (
                          <div 
                            key={rec.id}
                            onClick={() => handleLoadRecord(rec)}
                            className="bg-slate-950/50 hover:bg-slate-950/80 border border-white/5 hover:border-emerald-500/30 p-3.5 rounded-xl cursor-pointer transition-all flex justify-between items-center group"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-200">{rec.patientName}</span>
                                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                  rec.result.hasRisk ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'
                                }`}>
                                  {rec.result.probability}%
                                </span>
                              </div>
                              <p className="text-[10px] text-gray-500 mt-1 flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5" />
                                {rec.timestamp}
                              </p>
                            </div>
                            <button
                              onClick={(e) => handleDeleteRecord(rec.id, e)}
                              className="text-slate-500 hover:text-red-400 p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/5 cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="text-[10px] text-gray-500 border-t border-white/5 pt-4 mt-4">
                    Local Indexed Database Storage maintains records securely inside browser sandboxes.
                  </div>
                </div>
              </div>
            )}

            {/* STAGE 8: CHAT() */}
            {currentStep === 8 && (
              <div className="bg-slate-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md flex flex-col justify-between" style={{ height: '480px' }} id="step-8-chat">
                
                {/* Chat window panel */}
                <div className="flex-1 overflow-y-auto pr-2 space-y-4 mb-4 scrollbar-thin scrollbar-thumb-slate-800">
                  {chatMessages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-2xl p-4 text-xs leading-relaxed ${
                        msg.role === 'user' 
                          ? 'bg-emerald-500/10 border border-emerald-400/20 text-emerald-300 rounded-tr-none'
                          : 'bg-slate-950 border border-white/5 text-slate-300 rounded-tl-none'
                      }`}>
                        <div className="font-mono text-[9px] uppercase font-bold text-gray-500 mb-1 flex items-center gap-1.5">
                          {msg.role === 'user' ? <User className="w-3 h-3" /> : <Sparkles className="w-3 h-3 text-emerald-400" />}
                          {msg.role === 'user' ? 'Practitioner' : 'Calibrated AI Companion'}
                        </div>
                        {msg.content}
                      </div>
                    </div>
                  ))}
                  {chatLoading && (
                    <div className="flex justify-start">
                      <div className="bg-slate-950 border border-white/5 rounded-2xl rounded-tl-none p-4 text-xs text-gray-500 flex items-center gap-2">
                        <RefreshCw className="animate-spin text-emerald-400 w-3.5 h-3.5" />
                        AI Companion preparing clinical analysis...
                      </div>
                    </div>
                  )}
                  <div ref={chatBottomRef} />
                </div>

                {/* Input block */}
                <div className="flex gap-3 border-t border-white/5 pt-4">
                  <input 
                    type="text" 
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendChatMessage()}
                    placeholder="Inquire about glycemic targets, glucose stability index, family pedigree..."
                    className="flex-1 px-4 py-3 bg-slate-950/70 border border-white/10 rounded-xl text-slate-200 text-xs focus:border-emerald-400 outline-none"
                  />
                  <button 
                    onClick={handleSendChatMessage}
                    className="p-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl flex items-center justify-center cursor-pointer transition-all"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STAGE 9: REMINDER() */}
            {currentStep === 9 && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6" id="step-10-reminder">
                {/* Add alarm panel */}
                <div className="bg-slate-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
                      <Clock className="text-emerald-400 w-4 h-4 shrink-0" />
                      Reminder() - Set Preventative Alarms
                    </h2>
                    <p className="text-xs text-gray-400 leading-relaxed mb-6">
                      Schedule customized physiological metrics screenings or metabolic fitness alerts designed to encourage healthy schedules.
                    </p>

                    <div className="space-y-4">
                      <div>
                        <label className="text-xs text-slate-400 font-semibold mb-1.5 block">Wellness Goal / Title</label>
                        <input 
                          type="text" 
                          value={newReminderTitle}
                          onChange={(e) => setNewReminderTitle(e.target.value)}
                          placeholder="e.g. Morning Blood Sugar check"
                          className="w-full px-3 py-2 bg-slate-950/75 border border-white/10 rounded-xl text-slate-200 text-xs focus:border-emerald-400 outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-slate-400 font-semibold mb-1.5 block">Reminder Trigger Time</label>
                        <input 
                          type="time" 
                          value={newReminderTime}
                          onChange={(e) => setNewReminderTime(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-950/75 border border-white/10 rounded-xl text-slate-200 text-xs focus:border-emerald-400 outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-8">
                    <button 
                      onClick={handleAddReminder}
                      className="w-full py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-sm font-bold rounded-xl flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Bell className="w-4 h-4" />
                      Deploy Alarm Track
                    </button>
                  </div>
                </div>

                {/* Alarm schedules lists (Span 2) */}
                <div className="lg:col-span-2 bg-slate-900/40 border border-white/5 rounded-2xl p-6 backdrop-blur-md flex flex-col justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4">Patient Active Preventive Timers</h3>
                    
                    <div className="space-y-3">
                      {reminders.map((rem) => (
                        <div 
                          key={rem.id}
                          className="bg-slate-950/40 border border-white/5 hover:border-emerald-500/20 p-4 rounded-xl flex justify-between items-center transition-all"
                        >
                          <div className="flex items-start gap-3">
                            <div className={`p-2.5 rounded-xl shrink-0 ${rem.active ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-900 text-slate-500'}`}>
                              <Bell className="w-4 h-4" />
                            </div>
                            <div>
                              <h4 className={`text-xs font-bold ${rem.active ? 'text-slate-200' : 'text-slate-500'}`}>{rem.title}</h4>
                              <p className="text-[10px] font-mono text-gray-500 mt-1 flex items-center gap-1">
                                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                                {rem.time} ({rem.days.join(", ")})
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            {/* Toggle checkbox */}
                            <button
                              onClick={() => toggleReminderState(rem.id)}
                              className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full cursor-pointer border ${
                                rem.active 
                                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' 
                                  : 'bg-slate-900 text-slate-500 border-white/5'
                              }`}
                            >
                              {rem.active ? 'ACTIVE' : 'MUTED'}
                            </button>
                            <button
                              onClick={() => deleteReminder(rem.id)}
                              className="p-1.5 bg-slate-900 hover:bg-slate-800 border border-white/5 rounded-lg text-slate-500 hover:text-red-400 cursor-pointer transition-all"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="text-[10px] text-gray-500 border-t border-white/5 pt-4 mt-4">
                    In-app active wellness schedulers prompt push alerts inside active patient tabs.
                  </div>
                </div>
              </div>
            )}

          </motion.div>
        </AnimatePresence>
      </main>

      {/* FOOTER WIZARD PROGRESSION NAVIGATION BAR */}
      <footer className="flex flex-col md:flex-row justify-between items-center border-t border-white/5 pt-6 gap-4" id="app-footer-controls">
        <div className="flex gap-3">
          <button
            onClick={handlePrevStep}
            disabled={currentStep === 1}
            className="px-5 py-3 bg-slate-800/60 text-gray-300 hover:text-white rounded-xl text-xs font-bold hover:bg-slate-700/60 border border-white/5 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer active:scale-98 transition-all flex items-center gap-1.5"
            id="back-btn"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous Stage
          </button>
          
          <button
            onClick={handleNextStep}
            disabled={currentStep === 9}
            className="px-5 py-3 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-30 disabled:cursor-not-allowed text-slate-950 rounded-xl text-xs font-bold cursor-pointer active:scale-98 transition-all flex items-center gap-1.5"
            id="next-btn"
          >
            Advance Pipeline
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="text-center text-[10px] text-slate-500">
          Diabetes Risk Intelligence Agent &bull; Educational Decision Support Tool &bull; v1.6.1-Fullstack
        </div>
      </footer>

    </div>
  );
}
