export interface PatientData {
  pregnancies: number;
  glucose: number;
  bloodPressure: number;
  skinThickness: number;
  insulin: number;
  bmi: number;
  dpf: number;
  age: number;
}

export interface RiskAssessmentResult {
  hasRisk: boolean;
  probability: number;
  riskScore: number;
}
