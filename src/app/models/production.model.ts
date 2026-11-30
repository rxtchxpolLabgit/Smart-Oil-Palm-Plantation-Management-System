export interface HarvestRecord {
  id: string;
  date: string; // YYYY-MM-DD
  plotId: string;
  plotName: string;
  weightKg: number; // น้ำหนักทะลายปาล์ม (กก.)
  pricePerKg: number; // บาท / กก.
  totalAmount: number; // บาท (calculated: weight * price)
  buyerName: string; // โรงงานสกัดน้ำมันปาล์ม / ลานเท
  oilPercentage?: number; // เปอร์เซ็นต์น้ำมัน (18% - 22%)
  qualityGrade: 'A' | 'B' | 'C';
  notes?: string;
  createdAt: string;
}

export interface MonthlyProductionSummary {
  month: string; // "ม.ค.", "ก.พ.", ...
  monthKey: string; // "2026-01"
  totalWeightKg: number;
  totalRevenue: number;
  avgPricePerKg: number;
}
