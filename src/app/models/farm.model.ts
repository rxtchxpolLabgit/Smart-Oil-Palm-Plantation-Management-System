export interface FarmPlot {
  id: string;
  code: string;
  name: string;
  areaRai: number; // พื้นที่ (ไร่)
  treesCount: number; // จำนวนต้นปาล์ม
  palmAgeYears: number; // อายุปาล์ม (ปี)
  palmVariety: string; // พันธุ์ปาล์ม เช่น สุราษฎร์ธานี 7, สุราษฎร์ธานี 8, เทเนอรา (Tenera)
  soilType: string; // ดินร่วนปนทราย, ดินเหนียว
  irrigationType?: 'rain_fed' | 'irrigated'; // สวนอาศัยน้ำฝน หรือ มีระบบให้น้ำ
  location: string; // ตำบล/อำเภอ/จังหวัด
  coordinates?: { lat: number; lng: number };
  status: 'optimal' | 'attention' | 'dry';
  currentSoilMoisture: number; // %
  currentPh: number;
  lastHarvestDate?: string;
  notes?: string;
  createdAt: string;
}
