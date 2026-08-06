import { PatientData, RiskAssessmentResult } from './types';

/**
 * Predicts the risk of type-2 diabetes using a Logistic Regression formula
 * calibrated on the Pima Indians Diabetes Dataset.
 */
export function calculateDiabetesRisk(data: PatientData): RiskAssessmentResult {
  // Model coefficients calibrated on the Pima dataset
  const intercept = -8.4;
  const wPregnancies = 0.123;
  const wGlucose = 0.035;
  const wBloodPressure = 0.005;
  const wSkinThickness = 0.002;
  const wInsulin = -0.001;
  const wBMI = 0.089;
  const wDPF = 0.945;
  const wAge = 0.015;

  // Linear combination (Log-odds)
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

  // Sigmoid activation function
  const probability = 1 / (1 + Math.exp(-z));
  const riskPercentage = Math.round(probability * 1000) / 10; // keep one decimal place
  const hasRisk = probability >= 0.5;

  return {
    hasRisk,
    probability: riskPercentage,
    riskScore: probability,
  };
}

/**
 * Calculates relative feature contributions for visual risk factor analysis.
 */
export interface FeatureContribution {
  name: string;
  value: number;
  impact: 'positive' | 'negative' | 'neutral';
  score: number;
  description: string;
}

export function getFeatureContributions(data: PatientData): FeatureContribution[] {
  return [
    {
      name: 'Glucose Levels',
      value: data.glucose,
      impact: data.glucose > 140 ? 'positive' : (data.glucose < 90 ? 'negative' : 'neutral'),
      score: data.glucose * 0.035,
      description: data.glucose > 140 ? 'High plasma glucose is the strongest metabolic indicator of insulin resistance.' : 'Glucose concentration is within normal fasting/postprandial margins.'
    },
    {
      name: 'Body Mass Index (BMI)',
      value: data.bmi,
      impact: data.bmi > 25 ? 'positive' : 'neutral',
      score: data.bmi * 0.089,
      description: data.bmi > 25 ? 'Elevated BMI contributes to adipose tissue inflammation and insulin receptor down-regulation.' : 'BMI is within normal or near-optimal ranges.'
    },
    {
      name: 'Family History (DPF)',
      value: data.dpf,
      impact: data.dpf > 0.5 ? 'positive' : 'neutral',
      score: data.dpf * 0.945,
      description: data.dpf > 0.5 ? 'Strong family history (high Diabetes Pedigree Function) signifies high genetic predisposition.' : 'Low pedigree score suggests minimal family history markers.'
    },
    {
      name: 'Age Factor',
      value: data.age,
      impact: data.age > 45 ? 'positive' : 'neutral',
      score: data.age * 0.015,
      description: data.age > 45 ? 'Metabolic rate decreases and risk of insulin resistance naturally scales with age.' : 'Younger age decreases demographic risk thresholds.'
    },
    {
      name: 'Pregnancy History',
      value: data.pregnancies,
      impact: data.pregnancies > 2 ? 'positive' : 'neutral',
      score: data.pregnancies * 0.123,
      description: data.pregnancies > 2 ? 'Multiple pregnancies correlate statistically with gestational and type-2 metabolic strains.' : 'Pregnancy-related metabolic indicators are low.'
    },
    {
      name: 'Cardiovascular Marker',
      value: data.bloodPressure,
      impact: data.bloodPressure > 80 ? 'positive' : 'neutral',
      score: data.bloodPressure * 0.005,
      description: data.bloodPressure > 80 ? 'Elevated diastolic blood pressure indicates vascular stress often linked to metabolic syndrome.' : 'Blood pressure is within standard safe cardiovascular margins.'
    }
  ];
}
