export interface WateringRecord {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  plotId: string;
  plotName: string;
  durationMinutes: number; // ระยะเวลาเปิดน้ำ (นาที)
  waterVolumeLiters: number; // ปริมาณน้ำ (ลิตร)
  method: 'สปริงเกอร์เหวี่ยงรอบโคน' | 'มินิสปริงเกอร์' | 'น้ำหยด' | 'ร่องน้ำสวน';
  beforeMoisturePercent: number;
  afterMoisturePercent?: number;
  operator: string;
  notes?: string;
  createdAt: string;
}

export interface FertilizerRecord {
  id: string;
  date: string; // YYYY-MM-DD
  plotId: string;
  plotName: string;
  fertilizerType: string; // เช่น แม่ปุ๋ย 0-0-60 (MOP), 21-0-0 (แอมโมเนียมซัลเฟต), 15-15-15, โดโลไมท์, โบรอน
  amountKg: number;
  applicationMethod: 'หว่านทรงพุ่มห่างโคน 1.5 ม.' | 'หว่านกระจายใต้ทรงพุ่ม' | 'หยอดหลุมรอบโคน';
  soilPhAtApplication: number; // pH ในดินขณะใส่
  rainfallLast24h: number; // ฝน 24 ชม. ที่ผ่านมา
  rainfallForecastNext24h: number; // คาดการณ์ฝน 24 ชม. ข้างหน้า
  operator: string;
  notes?: string;
  createdAt: string;
}

export interface WateringSchedulePlan {
  roundsPerDay: number;
  roundsPerDayLabel: string;
  litersPerTreePerRound: number;
  totalLitersPerDay: number;
  nextWaterDateTh: string;
}

export interface IrrigationAdvisory {
  recommendation: 'DO_WATER' | 'OPTIMAL_WAIT' | 'DO_NOT_WATER' | 'WATERLOGGED_RISK';
  title: string;
  message: string;
  targetWindowTh: string; // เช่น "แนะนำให้น้ำช่วงเช้าตรู่ 06:00 - 08:30 น."
  urgency: 'low' | 'medium' | 'high';
  moistureTrend: string;
  forecastRainImpact: string;
  wateringPlan: WateringSchedulePlan;
}

export interface FertilizerFactorCheck {
  id: 'rain' | 'ph' | 'moisture' | 'weather';
  label: string;
  icon: string;
  valueText: string;
  status: 'good' | 'warn' | 'bad';
  score: number;
  maxScore: number;
  detail: string;
}

export interface FertilizerTimeWindow {
  windowLabel: string;
  periodTh: string;
  status: 'recommended' | 'caution' | 'avoid';
  statusLabel: string;
  reason: string;
}

export interface FertilizerSchedulePlan {
  recommendedDateTh: string;
  daysUntilNext: number;
  roundsPerDay: number;
  roundsPerDayLabel: string;
  dosePerTreeKg: number;
  totalGardenKg: number;
  dosePerRoundKg: number;
  doseNote: string;
}

export interface FertilizerRoiAnalysis {
  palmPricePerKg: number;
  fertilizerCostPerKg: number;
  totalFertilizerCostBaht: number;
  expectedYieldGainKg: number;
  expectedRevenueGainBaht: number;
  breakEvenKgNeeded: number;
  netProfitGainBaht: number;
  roiPercent: number;
  verdictTh: string;
}

export interface FertilizerAdvisory {
  canFertilize: boolean;
  readinessScore: number;
  verdictLevel: 'APPLY_NOW' | 'CAUTION' | 'DO_NOT_APPLY';
  statusText: string;
  isRainFedMode: boolean;
  soilNpk: {
    n: number;
    p: number;
    k: number;
    statusTh: string;
  };
  conditionAnalysis: {
    soilMoistureStatus: string;
    soilPhStatus: string;
    rainRiskStatus: string;
  };
  factors: FertilizerFactorCheck[];
  timeWindows: FertilizerTimeWindow[];
  schedulePlan: FertilizerSchedulePlan;
  roiAnalysis: FertilizerRoiAnalysis;
  recommendationNote: string;
  recommendedTiming: string;
}
