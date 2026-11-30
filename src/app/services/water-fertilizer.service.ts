import { Injectable, signal, computed } from '@angular/core';
import { 
  WateringRecord, 
  FertilizerRecord, 
  IrrigationAdvisory, 
  FertilizerAdvisory 
} from '../models/water-fertilizer.model';
import { SensorSimulationService } from './sensor-simulation.service';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root'
})
export class WaterFertilizerService {
  private wateringLogsSignal = signal<WateringRecord[]>([]);
  public readonly wateringLogs = this.wateringLogsSignal.asReadonly();

  private fertilizerLogsSignal = signal<FertilizerRecord[]>([]);
  public readonly fertilizerLogs = this.fertilizerLogsSignal.asReadonly();

  constructor(
    private sensorSim: SensorSimulationService,
    private toastService: ToastService
  ) {
    this.loadInitialLogs();
  }

  private loadInitialLogs() {
    const savedWater = localStorage.getItem('smart_palm_watering_logs');
    if (savedWater) {
      try {
        this.wateringLogsSignal.set(JSON.parse(savedWater));
      } catch (e) { console.error(e); }
    } else {
      // Seed Watering Records
      this.wateringLogsSignal.set([
        {
          id: 'w-001',
          date: '2026-11-28',
          time: '06:30',
          plotId: 'plot-001',
          plotName: 'แปลงสุวรรณปาล์ม (โซน A)',
          durationMinutes: 45,
          waterVolumeLiters: 12500,
          method: 'สปริงเกอร์เหวี่ยงรอบโคน',
          beforeMoisturePercent: 38.2,
          afterMoisturePercent: 54.0,
          operator: 'นายประดิษฐ์ ชุ่มชื้น',
          notes: 'ให้น้ำรอบเช้าตรู่ตามรอบ ความชื้นปรับขึ้นมาในเกณฑ์ปกติ',
          createdAt: '2026-11-28T07:30:00'
        },
        {
          id: 'w-002',
          date: '2026-11-26',
          time: '07:00',
          plotId: 'plot-002',
          plotName: 'แปลงวังวิเศษ (โซน B)',
          durationMinutes: 60,
          waterVolumeLiters: 18000,
          method: 'สปริงเกอร์เหวี่ยงรอบโคน',
          beforeMoisturePercent: 36.5,
          afterMoisturePercent: 52.8,
          operator: 'นายประดิษฐ์ ชุ่มชื้น',
          notes: 'ให้น้ำก่อนรอบตัดแต่งทางใบ',
          createdAt: '2026-11-26T08:15:00'
        },
        {
          id: 'w-003',
          date: '2026-11-23',
          time: '17:00',
          plotId: 'plot-003',
          plotName: 'แปลงห้วยยอดอัจฉริยะ (โซน C)',
          durationMinutes: 40,
          waterVolumeLiters: 9200,
          method: 'มินิสปริงเกอร์',
          beforeMoisturePercent: 41.0,
          afterMoisturePercent: 56.5,
          operator: 'นายสนอง บุญเกิด',
          notes: 'ให้น้ำรอบเย็นเพื่อเตรียมแปลง',
          createdAt: '2026-11-23T18:00:00'
        }
      ]);
      this.saveWateringLogs();
    }

    const savedFert = localStorage.getItem('smart_palm_fertilizer_logs');
    if (savedFert) {
      try {
        this.fertilizerLogsSignal.set(JSON.parse(savedFert));
      } catch (e) { console.error(e); }
    } else {
      // Seed Fertilizer Records
      this.fertilizerLogsSignal.set([
        {
          id: 'f-001',
          date: '2026-11-20',
          plotId: 'plot-001',
          plotName: 'แปลงสุวรรณปาล์ม (โซน A)',
          fertilizerType: 'แม่ปุ๋ยโพแทสเซียมคลอไรด์ 0-0-60 (MOP)',
          amountKg: 1000,
          applicationMethod: 'หว่านทรงพุ่มห่างโคน 1.5 ม.',
          soilPhAtApplication: 6.2,
          rainfallLast24h: 0.0,
          rainfallForecastNext24h: 5.0,
          operator: 'ทีมงานสวนแปลงที่ 1',
          notes: 'ดินมีความชื้นหมาดเหมาะสม ไม่มีฝนหนักชะล้าง ปุ๋ยละลายซึมลงดินดี',
          createdAt: '2026-11-20T11:00:00'
        },
        {
          id: 'f-002',
          date: '2026-10-15',
          plotId: 'plot-002',
          plotName: 'แปลงวังวิเศษ (โซน B)',
          fertilizerType: 'โดโลไมท์ ปรับสภาพความเป็นกรดของดิน',
          amountKg: 1500,
          applicationMethod: 'หว่านกระจายใต้ทรงพุ่ม',
          soilPhAtApplication: 5.4,
          rainfallLast24h: 12.0,
          rainfallForecastNext24h: 8.0,
          operator: 'สมชาย และทีมงาน',
          notes: 'หว่านโดโลไมท์เพื่อปรับค่า pH จาก 5.4 ให้ขึ้นมาอยู่ในเกณฑ์ 6.0',
          createdAt: '2026-10-15T15:30:00'
        }
      ]);
      this.saveFertilizerLogs();
    }
  }

  // --- Dynamic Irrigation Advisory ---
  public getIrrigationAdvisory(): IrrigationAdvisory {
    const sensors = this.sensorSim.sensors();
    const moisture = sensors.find(s => s.type === 'soil_moisture')?.value ?? 48.5;
    const rain = sensors.find(s => s.type === 'rainfall')?.value ?? 0.0;
    const isRaining = rain > 1.0 || this.sensorSim.config().rainSimulationActive;

    if (isRaining || moisture > 72) {
      return {
        recommendation: 'WATERLOGGED_RISK',
        title: 'ดินอิ่มตัวด้วยน้ำ (งดการให้น้ำเด็ดขาด)',
        message: 'ระดับความชื้นในดินสูงเกิน 72% หรือมีฝนตกชุก การให้น้ำซ้ำซ้อนจะทำให้รากขาดออกซิเจนและเกิดเชื้อราการเน่า',
        targetWindowTh: 'ไม่แนะนำให้เปิดน้ำในระยะ 48 ชั่วโมงนี้ รอให้ดินระบายน้ำตามธรรมชาติ',
        urgency: 'high',
        moistureTrend: 'ความชื้นสะสมสูง ดินอิ่มน้ำ',
        forecastRainImpact: 'กลุ่มฝนยังคงตกต่อเนื่องในพื้นที่'
      };
    } else if (moisture < 42) {
      return {
        recommendation: 'DO_WATER',
        title: 'ควรพิจารณาให้น้ำในแปลง',
        message: 'ความชื้นในดินลดลงเหลือ ' + moisture + '% ซึ่งต่ำกว่าเกณฑ์การเจริญเติบโตที่สมบูรณ์ (45-65%)',
        targetWindowTh: 'แนะนำช่วงเช้าตรู่ 06:00 - 08:30 น. (ลดการระเหยของน้ำ) หรือช่วงเย็น 16:30 - 18:00 น.',
        urgency: 'high',
        moistureTrend: 'แนวโน้มลดลงต่อเนื่อง อัตราการคายน้ำสูง',
        forecastRainImpact: 'ไม่มีแนวโน้มฝนตกหนักชดเชยใน 6 ชม. ข้างหน้า'
      };
    } else {
      return {
        recommendation: 'OPTIMAL_WAIT',
        title: 'ความชื้นในดินอยู่ในเกณฑ์สมดุล',
        message: 'ระดับความชื้น ' + moisture + '% อยู่ในเกณฑ์เหมาะสมต่อการดูดซึมอาหารของรากปาล์มน้ำมัน',
        targetWindowTh: 'ยังไม่ต้องเปิดระบบน้ำ เฝ้าระวังรอบต่อไปในอีก 24 ชั่วโมง',
        urgency: 'low',
        moistureTrend: 'ความชื้นทรงตัวสม่ำเสมอ',
        forecastRainImpact: 'สภาพอากาศเอื้ออำนวย'
      };
    }
  }

  // --- Dynamic Fertilizer Timing Advisory ---
  // Note: Only advises on WHEN / readiness conditions (pH, moisture, rain risk), not formula/dosage
  public getFertilizerAdvisory(): FertilizerAdvisory {
    const sensors = this.sensorSim.sensors();
    const moisture = sensors.find(s => s.type === 'soil_moisture')?.value ?? 48.5;
    const ph = sensors.find(s => s.type === 'soil_ph')?.value ?? 6.2;
    const rain = sensors.find(s => s.type === 'rainfall')?.value ?? 0.0;
    const isRaining = rain > 2.0 || this.sensorSim.config().rainSimulationActive;

    const moistureOk = moisture >= 40 && moisture <= 68;
    const phOk = ph >= 5.5 && ph <= 6.8;
    const rainOk = !isRaining;

    const canFertilize = moistureOk && phOk && rainOk;

    let soilMoistureStatus = moistureOk 
      ? `ความชื้นดิน (${moisture}%) ดินหมาดเหมาะสม ช่วยให้ปุ๋ยละลายซึมสู่รากได้ดี` 
      : moisture < 40 
        ? `ดินแห้งเกินไป (${moisture}%) หากใส่ปุ๋ยเคมีอาจทำให้รากไหม้จากความเข้มข้นสารละลาย`
        : `ดินแฉะเกินไป (${moisture}%) เสี่ยงต่อการชะล้างปุ๋ย`;

    let soilPhStatus = phOk
      ? `ค่า pH (${ph}) อยู่ในช่วงเหมาะสม (5.5 - 6.5) รากปาล์มสามารถดูดซึมธาตุอาหารได้เต็มประสิทธิภาพ`
      : ph < 5.5
        ? `ค่า pH (${ph}) มีสภาพเป็นกรดเกินไป ประสิทธิภาพการดูดซึมปุ๋ยจะลดลง ควรใส่โดโลไมท์ปรับปรุงดินก่อน`
        : `ค่า pH (${ph}) สูงกว่าเกณฑ์ปกติ อาจขัดขวางการดูดซึมจุลธาตุอาหาร`;

    let rainRiskStatus = rainOk
      ? 'ไม่มีฝนตกหนัก คาดการณ์ฝนต่ำ เหมาะสมในการหว่านปุ๋ย'
      : 'ตรวจพบฝนตกหรือเสี่ยงฝนตกหนัก น้ำฝนจะชะล้างปุ๋ยออกนอกบริเวณทรงพุ่มสูญเปล่า';

    let statusText = canFertilize 
      ? 'สภาพแวดล้อมพร้อมสำหรับการพิจารณาใส่ปุ๋ย' 
      : 'ยังไม่ควรใส่ปุ๋ยในขณะนี้ (สภาพแวดล้อมไม่เอื้ออำนวย)';

    let recommendationNote = canFertilize
      ? 'สภาวะความชื้นในดินและค่า pH สมบูรณ์ต่อการดูดซึมธาตุอาหาร และไม่มีความเสี่ยงฝนตกหนักชะล้าง'
      : 'แนะนำให้รอปรับปรุงสภาพดิน (pH หรือความชื้น) หรือรอให้ฝนทิ้งช่วงก่อนดำเนินการ';

    let recommendedTiming = canFertilize
      ? 'ช่วงเช้า 07:00 - 10:00 น. ในวันที่แดดไม่จัดเกินไป'
      : 'รอประเมินผลอีกครั้งหลังดินมีความชื้น 45-60% และ pH อยู่ระหว่าง 5.5 - 6.5';

    return {
      canFertilize,
      statusText,
      conditionAnalysis: {
        soilMoistureStatus,
        soilPhStatus,
        rainRiskStatus
      },
      recommendationNote,
      recommendedTiming
    };
  }

  // --- CRUD Watering ---
  public addWateringRecord(rec: Omit<WateringRecord, 'id' | 'createdAt'>): WateringRecord {
    const newRec: WateringRecord = {
      ...rec,
      id: 'w-' + Date.now(),
      createdAt: new Date().toISOString()
    };
    this.wateringLogsSignal.update(list => [newRec, ...list]);
    this.saveWateringLogs();
    this.toastService.success('บันทึกการให้น้ำสำเร็จ', `บันทึกการให้น้ำ ${newRec.plotName} ระยะเวลา ${newRec.durationMinutes} นาที เรียบร้อยแล้ว`);
    return newRec;
  }

  public updateWateringRecord(id: string, updates: Partial<WateringRecord>) {
    this.wateringLogsSignal.update(list =>
      list.map(w => w.id === id ? { ...w, ...updates } : w)
    );
    this.saveWateringLogs();
    this.toastService.success('อัปเดตสำเร็จ', 'แก้ไขบันทึกการให้น้ำเรียบร้อยแล้ว');
  }

  public deleteWateringRecord(id: string) {
    this.wateringLogsSignal.update(list => list.filter(w => w.id !== id));
    this.saveWateringLogs();
    this.toastService.info('ลบข้อมูลแล้ว', 'ลบบันทึกการให้น้ำเรียบร้อยแล้ว');
  }

  private saveWateringLogs() {
    try {
      localStorage.setItem('smart_palm_watering_logs', JSON.stringify(this.wateringLogsSignal()));
    } catch (e) { console.error(e); }
  }

  // --- CRUD Fertilizer ---
  public addFertilizerRecord(rec: Omit<FertilizerRecord, 'id' | 'createdAt'>): FertilizerRecord {
    const newRec: FertilizerRecord = {
      ...rec,
      id: 'f-' + Date.now(),
      createdAt: new Date().toISOString()
    };
    this.fertilizerLogsSignal.update(list => [newRec, ...list]);
    this.saveFertilizerLogs();
    this.toastService.success('บันทึกการใส่ปุ๋ยสำเร็จ', `บันทึก "${newRec.fertilizerType}" ที่ ${newRec.plotName} เรียบร้อยแล้ว`);
    return newRec;
  }

  public updateFertilizerRecord(id: string, updates: Partial<FertilizerRecord>) {
    this.fertilizerLogsSignal.update(list =>
      list.map(f => f.id === id ? { ...f, ...updates } : f)
    );
    this.saveFertilizerLogs();
    this.toastService.success('อัปเดตสำเร็จ', 'แก้ไขบันทึกการใส่ปุ๋ยเรียบร้อยแล้ว');
  }

  public deleteFertilizerRecord(id: string) {
    this.fertilizerLogsSignal.update(list => list.filter(f => f.id !== id));
    this.saveFertilizerLogs();
    this.toastService.info('ลบข้อมูลแล้ว', 'ลบบันทึกการใส่ปุ๋ยเรียบร้อยแล้ว');
  }

  private saveFertilizerLogs() {
    try {
      localStorage.setItem('smart_palm_fertilizer_logs', JSON.stringify(this.fertilizerLogsSignal()));
    } catch (e) { console.error(e); }
  }
}
