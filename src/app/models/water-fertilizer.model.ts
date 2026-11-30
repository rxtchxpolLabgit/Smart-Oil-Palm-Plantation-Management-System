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

export interface IrrigationAdvisory {
  recommendation: 'DO_WATER' | 'OPTIMAL_WAIT' | 'DO_NOT_WATER' | 'WATERLOGGED_RISK';
  title: string;
  message: string;
  targetWindowTh: string; // เช่น "แนะนำให้น้ำช่วงเช้าตรู่ 06:00 - 08:30 น."
  urgency: 'low' | 'medium' | 'high';
  moistureTrend: string;
  forecastRainImpact: string;
}

export interface FertilizerAdvisory {
  canFertilize: boolean;
  statusText: string;
  conditionAnalysis: {
    soilMoistureStatus: string;
    soilPhStatus: string;
    rainRiskStatus: string;
  };
  recommendationNote: string;
  recommendedTiming: string;
}
