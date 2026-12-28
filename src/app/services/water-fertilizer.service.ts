import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { 
  WateringRecord, 
  FertilizerRecord, 
  IrrigationAdvisory, 
  FertilizerAdvisory 
} from '../models/water-fertilizer.model';
import { SensorSimulationService } from './sensor-simulation.service';
import { WeatherService } from './weather.service';
import { FarmService } from './farm.service';
import { ProductionService } from './production.service';
import { ToastService } from './toast.service';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class WaterFertilizerService {
  private wateringLogsSignal = signal<WateringRecord[]>([]);
  public readonly wateringLogs = this.wateringLogsSignal.asReadonly();

  private fertilizerLogsSignal = signal<FertilizerRecord[]>([]);
  public readonly fertilizerLogs = this.fertilizerLogsSignal.asReadonly();

  // Rain-fed vs Irrigated Farm Mode (Default: rain_fed per farmer survey insight)
  public readonly farmWaterMode = signal<'rain_fed' | 'irrigated'>(this.loadWaterMode());
  public readonly fertilizerCostPerKg = signal<number>(18.5);

  private authService = inject(AuthService);

  constructor(
    private sensorSim: SensorSimulationService,
    private weatherService: WeatherService,
    private farmService: FarmService,
    private productionService: ProductionService,
    private toastService: ToastService
  ) {
    effect(() => {
      const user = this.authService.currentUser();
      this.loadInitialLogs(user?.id ?? 'guest');
    });
  }

  private getWaterKey(userId?: string): string {
    const uid = userId ?? this.authService.currentUser()?.id ?? 'guest';
    return `smart_palm_watering_logs_${uid}`;
  }

  private getFertKey(userId?: string): string {
    const uid = userId ?? this.authService.currentUser()?.id ?? 'guest';
    return `smart_palm_fertilizer_logs_${uid}`;
  }

  private loadWaterMode(): 'rain_fed' | 'irrigated' {
    const saved = localStorage.getItem('smart_palm_water_mode');
    return saved === 'irrigated' ? 'irrigated' : 'rain_fed';
  }

  public setFarmWaterMode(mode: 'rain_fed' | 'irrigated') {
    this.farmWaterMode.set(mode);
    localStorage.setItem('smart_palm_water_mode', mode);
    this.toastService.info(
      mode === 'rain_fed' ? 'เปิดโหมดสวนอาศัยน้ำฝน' : 'เปิดโหมดมีระบบให้น้ำ',
      mode === 'rain_fed'
        ? 'AI จะเน้นการรักษาความชื้นแบบประหยัดงบและจังหวะใส่ปุ๋ยรับฝน'
        : 'AI จะคำนวณรอบเปิดสปริงเกอร์และปริมาณน้ำต่อต้นให้อัตโนมัติ'
    );
  }

  public setFertilizerCostPerKg(cost: number) {
    if (cost > 0) {
      this.fertilizerCostPerKg.set(Number(cost.toFixed(2)));
    }
  }

  private loadInitialLogs(userId: string) {
    const savedWater = localStorage.getItem(this.getWaterKey(userId));
    if (savedWater) {
      try {
        this.wateringLogsSignal.set(JSON.parse(savedWater));
      } catch (e) { console.error(e); }
    } else if (userId !== 'usr-admin-01') {
      this.wateringLogsSignal.set([]);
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

    const savedFert = localStorage.getItem(this.getFertKey(userId));
    if (savedFert) {
      try {
        this.fertilizerLogsSignal.set(JSON.parse(savedFert));
      } catch (e) { console.error(e); }
    } else if (userId !== 'usr-admin-01') {
      this.fertilizerLogsSignal.set([]);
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

  private formatThaiDateOffset(offsetDays: number): string {
    const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getDate()} ${thaiMonths[d.getMonth()]} ${d.getFullYear() + 543}`;
  }

  // --- Dynamic Irrigation Advisory ---
  public getIrrigationAdvisory(): IrrigationAdvisory {
    const sensors = this.sensorSim.sensors();
    const moisture = sensors.find(s => s.type === 'soil_moisture')?.value ?? 48.5;
    const rain = sensors.find(s => s.type === 'rainfall')?.value ?? 0.0;
    const isRaining = rain > 1.0 || this.sensorSim.config().rainSimulationActive;
    const totalTrees = this.farmService.activeTreesCount();
    const isRainFed = this.farmWaterMode() === 'rain_fed';

    if (isRainFed) {
      if (isRaining || moisture > 72) {
        return {
          recommendation: 'WATERLOGGED_RISK',
          title: 'โหมดอาศัยน้ำฝน: ความชื้นสูง / มีฝนตกในพื้นที่',
          message: `ความชื้นในดิน ${moisture}% (อาศัยน้ำฝน) ควรเปิดทางระบายน้ำในร่องสวนหากมีน้ำขัง และงดการใส่ปุ๋ยชั่วคราว`,
          targetWindowTh: 'ไม่ต้องให้น้ำเพิ่ม — ตรวจสอบการระบายน้ำบริเวณโคนต้น',
          urgency: 'low',
          moistureTrend: 'ได้รับน้ำฝนเพียงพอแล้ว',
          forecastRainImpact: 'มีน้ำฝนเติมความชื้นในชั้นดิน',
          wateringPlan: {
            roundsPerDay: 0,
            roundsPerDayLabel: 'สวนอาศัยน้ำฝน (0 รอบเปิดปั๊ม)',
            litersPerTreePerRound: 0,
            totalLitersPerDay: 0,
            nextWaterDateTh: 'อาศัยน้ำฝนธรรมชาติ'
          }
        };
      } else if (moisture < 42) {
        return {
          recommendation: 'DO_WATER',
          title: 'โหมดอาศัยน้ำฝน: ดินเริ่มแห้ง ควรคลุมโคนรักษาความชื้น',
          message: `ความชื้นลดลงเหลือ ${moisture}% สำหรับสวนที่ไม่มีระบบน้ำ แนะนำนำทางใบปาล์มหรือทะลายเปล่าคลุมโคน (Mulching) เพื่อลดการระเหยน้ำ 30-40%`,
          targetWindowTh: 'คลุมโคนรักษาความชื้นทันที และรอจังหวะฝนโปรยเพื่อบำรุงปุ๋ย',
          urgency: 'high',
          moistureTrend: 'ดินแห้ง — ควรคลุมโคนลดการคายน้ำ',
          forecastRainImpact: 'รอฝนหรือกักเก็บความชื้นหน้าดิน',
          wateringPlan: {
            roundsPerDay: 0,
            roundsPerDayLabel: 'คลุมโคนรักษาความชื้น (ไม่ใช้ระบบน้ำ)',
            litersPerTreePerRound: 0,
            totalLitersPerDay: 0,
            nextWaterDateTh: 'แนะนำคลุมโคนวันนี้'
          }
        };
      } else {
        return {
          recommendation: 'OPTIMAL_WAIT',
          title: 'โหมดอาศัยน้ำฝน: ความชื้นดินสมดุลตามธรรมชาติ',
          message: `ระดับความชื้น ${moisture}% เพียงพอต่อการเจริญเติบโตและการดูดซึมธาตุอาหารโดยไม่ต้องเสียค่าสูบน้ำ`,
          targetWindowTh: 'รักษาสภาพหน้าดินและเตรียมพร้อมหว่านปุ๋ยเมื่อค่า pH และฝนเอื้ออำนวย',
          urgency: 'low',
          moistureTrend: 'ความชื้นธรรมชาติสมดุล',
          forecastRainImpact: 'เหมาะสำหรับเก็บกักความชื้นในแปลง',
          wateringPlan: {
            roundsPerDay: 0,
            roundsPerDayLabel: 'สวนอาศัยน้ำฝน (สมดุล ไม่ต้องเปิดน้ำ)',
            litersPerTreePerRound: 0,
            totalLitersPerDay: 0,
            nextWaterDateTh: 'ติดตามทุก 24 ชม.'
          }
        };
      }
    }

    if (isRaining || moisture > 72) {
      return {
        recommendation: 'WATERLOGGED_RISK',
        title: 'ดินอิ่มตัวด้วยน้ำ (งดการให้น้ำเด็ดขาด)',
        message: 'ระดับความชื้นในดินสูงเกิน 72% หรือมีฝนตกชุก การให้น้ำซ้ำซ้อนจะทำให้รากขาดออกซิเจนและเกิดเชื้อราการเน่า',
        targetWindowTh: 'ไม่แนะนำให้เปิดน้ำในระยะ 48 ชั่วโมงนี้ รอให้ดินระบายน้ำตามธรรมชาติ',
        urgency: 'high',
        moistureTrend: 'ความชื้นสะสมสูง ดินอิ่มน้ำ',
        forecastRainImpact: 'กลุ่มฝนยังคงตกต่อเนื่องในพื้นที่',
        wateringPlan: {
          roundsPerDay: 0,
          roundsPerDayLabel: 'งดให้น้ำ (0 รอบ/วัน)',
          litersPerTreePerRound: 0,
          totalLitersPerDay: 0,
          nextWaterDateTh: `ประเมินใหม่ ${this.formatThaiDateOffset(2)}`
        }
      };
    } else if (moisture < 42) {
      const litersPerTree = 120;
      const rounds = 2;
      return {
        recommendation: 'DO_WATER',
        title: 'ควรพิจารณาให้น้ำในแปลง',
        message: 'ความชื้นในดินลดลงเหลือ ' + moisture + '% ซึ่งต่ำกว่าเกณฑ์การเจริญเติบโตที่สมบูรณ์ (45-65%)',
        targetWindowTh: 'แนะนำช่วงเช้าตรู่ 06:00 - 08:30 น. (ลดการระเหยของน้ำ) หรือช่วงเย็น 16:30 - 18:00 น.',
        urgency: 'high',
        moistureTrend: 'แนวโน้มลดลงต่อเนื่อง อัตราการคายน้ำสูง',
        forecastRainImpact: 'ไม่มีแนวโน้มฝนตกหนักชดเชยใน 6 ชม. ข้างหน้า',
        wateringPlan: {
          roundsPerDay: rounds,
          roundsPerDayLabel: '2 รอบ/วัน (เช้า 06:00 น. + เย็น 16:30 น.)',
          litersPerTreePerRound: litersPerTree,
          totalLitersPerDay: totalTrees * litersPerTree * rounds,
          nextWaterDateTh: `วันนี้ (${this.formatThaiDateOffset(0)}) — เร่งด่วน`
        }
      };
    } else {
      const litersPerTree = 90;
      const rounds = 1;
      return {
        recommendation: 'OPTIMAL_WAIT',
        title: 'ความชื้นในดินอยู่ในเกณฑ์สมดุล',
        message: 'ระดับความชื้น ' + moisture + '% อยู่ในเกณฑ์เหมาะสมต่อการดูดซึมอาหารของรากปาล์มน้ำมัน',
        targetWindowTh: 'ยังไม่ต้องเปิดระบบน้ำ หรือให้น้ำเสริมเบา ๆ รอบเช้า',
        urgency: 'low',
        moistureTrend: 'ความชื้นทรงตัวสม่ำเสมอ',
        forecastRainImpact: 'สภาพอากาศเอื้ออำนวย',
        wateringPlan: {
          roundsPerDay: rounds,
          roundsPerDayLabel: '1 รอบ/วัน (ช่วงเช้า 06:30 - 08:00 น.)',
          litersPerTreePerRound: litersPerTree,
          totalLitersPerDay: totalTrees * litersPerTree * rounds,
          nextWaterDateTh: `วันนี้ (${this.formatThaiDateOffset(0)}) — รอบปกติ`
        }
      };
    }
  }

  // --- Dynamic AI Fertilizer Timing Advisory ---
  // Note: Only advises on WHEN / readiness conditions (rain, pH, moisture, weather), not formula/dosage
  public getFertilizerAdvisory(): FertilizerAdvisory {
    const sensors = this.sensorSim.sensors();
    const weather = this.weatherService.weather();

    const moisture = sensors.find(s => s.type === 'soil_moisture')?.value ?? 48.5;
    const ph = sensors.find(s => s.type === 'soil_ph')?.value ?? 6.2;
    const rain = sensors.find(s => s.type === 'rainfall')?.value ?? 0.0;
    const temp = sensors.find(s => s.type === 'temperature')?.value ?? weather.temperature;
    const humidity = sensors.find(s => s.type === 'humidity')?.value ?? weather.humidity;

    const rainSimActive = this.sensorSim.config().rainSimulationActive;
    const rainProb = weather.popRain;
    const heavyRain = rain > 5.0 || rainSimActive || rainProb >= 70;
    const lightRain = !heavyRain && (rain > 1.0 || rainProb >= 40);

    // 1. Rain & Runoff Factor (max 35 pts)
    let rainScore = 35;
    let rainStatus: 'good' | 'warn' | 'bad' = 'good';
    let rainRiskStatus = `ปริมาณฝน ${rain} mm (โอกาสเกิดฝน ${rainProb}%) — ไม่มีความเสี่ยงฝนชะล้างปุ๋ย`;
    if (heavyRain) {
      rainScore = 0;
      rainStatus = 'bad';
      rainRiskStatus = `ตรวจพบฝนตก/เสี่ยงฝนตกหนัก (${rain} mm, โอกาสฝน ${rainProb}%) น้ำฝนจะชะล้างปุ๋ยออกนอกทรงพุ่ม`;
    } else if (lightRain) {
      rainScore = 18;
      rainStatus = 'warn';
      rainRiskStatus = `มีฝนโปรยปรายหรือโอกาสฝนปานกลาง (${rainProb}%) ควรติดตามเรดาร์ฝนก่อนหว่านปุ๋ย`;
    }

    // 2. Soil pH Factor (max 25 pts)
    let phScore = 25;
    let phStatus: 'good' | 'warn' | 'bad' = 'good';
    let soilPhStatus = `ค่า pH ${ph} อยู่ในช่วงเหมาะสม (5.5 - 6.5) รากปาล์มดูดซึมธาตุอาหารได้เต็มประสิทธิภาพ`;
    if (ph < 5.0 || ph > 7.2) {
      phScore = 0;
      phStatus = 'bad';
      soilPhStatus = ph < 5.0
        ? `ค่า pH ${ph} เป็นกรดจัด ธาตุอาหารจะถูกตรึงในดิน ควรปรับสภาพดินก่อนใส่ปุ๋ย`
        : `ค่า pH ${ph} เป็นด่างสูง ขัดขวางการดูดซึมจุลธาตุอาหาร`;
    } else if (ph < 5.5 || ph > 6.5) {
      phScore = 14;
      phStatus = 'warn';
      soilPhStatus = ph < 5.5
        ? `ค่า pH ${ph} ค่อนข้างเป็นกรด (ต่ำกว่า 5.5) ประสิทธิภาพการดูดซึมปุ๋ยลดลงเล็กน้อย`
        : `ค่า pH ${ph} ค่อนข้างสูง (เกิน 6.5) ควรติดตามค่าดินอย่างต่อเนื่อง`;
    }

    // 3. Soil Moisture Factor (max 25 pts)
    let moistureScore = 25;
    let moistureStatus: 'good' | 'warn' | 'bad' = 'good';
    let soilMoistureStatus = `ความชื้นดิน ${moisture}% ดินหมาดกำลังดี ช่วยให้ปุ๋ยละลายและซึมเข้าสู่เขตรากได้เหมาะสม`;
    if (moisture < 38 || moisture > 76) {
      moistureScore = 5;
      moistureStatus = 'bad';
      soilMoistureStatus = moisture < 38
        ? `ดินแห้งเกินไป (${moisture}%) ปุ๋ยไม่ละลายและอาจทำให้รากปาล์มเกิดอาการเค็ม/ไหม้`
        : `ดินแฉะอิ่มน้ำ (${moisture}%) เสี่ยงต่อการชะล้างปุ๋ยลงชั้นดินลึกและรากขาดออกซิเจน`;
    } else if (moisture < 45 || moisture > 70) {
      moistureScore = 15;
      moistureStatus = 'warn';
      soilMoistureStatus = moisture < 45
        ? `ความชื้นดิน ${moisture}% ค่อนข้างต่ำ ควรให้น้ำเล็กน้อยก่อนหรือหลังใส่ปุ๋ย`
        : `ความชื้นดิน ${moisture}% ค่อนข้างสูง ควรรอให้ดินหมาดลงเล็กน้อย`;
    }

    // 4. Weather (Temp & Humidity) Factor (max 15 pts)
    let weatherScore = 15;
    let weatherStatus: 'good' | 'warn' | 'bad' = 'good';
    let weatherDetail = `อุณหภูมิ ${temp}°C, ความชื้นอากาศ ${humidity}% — การระเหิดสูญเสียไนโตรเจนต่ำ`;
    if (temp > 35.5 || humidity < 45) {
      weatherScore = 4;
      weatherStatus = 'bad';
      weatherDetail = `อากาศร้อนจัด (${temp}°C) เสี่ยงปุ๋ยระเหิดสูญเสียสูง ไม่ควรหว่านช่วงแดดจัด`;
    } else if (temp > 33.5) {
      weatherScore = 9;
      weatherStatus = 'warn';
      weatherDetail = `อุณหภูมิค่อนข้างสูง (${temp}°C) แนะนำให้ใส่เฉพาะช่วงเช้าตรู่หรือช่วงเย็น`;
    }

    let readinessScore = rainScore + phScore + moistureScore + weatherScore;
    if (heavyRain && readinessScore > 38) {
      readinessScore = 35;
    }

    const verdictLevel: 'APPLY_NOW' | 'CAUTION' | 'DO_NOT_APPLY' =
      readinessScore >= 75 && !heavyRain
        ? 'APPLY_NOW'
        : readinessScore >= 50 && !heavyRain
          ? 'CAUTION'
          : 'DO_NOT_APPLY';

    const canFertilize = verdictLevel === 'APPLY_NOW';

    const statusText =
      verdictLevel === 'APPLY_NOW'
        ? 'เหมาะสม — สามารถใส่ปุ๋ยได้'
        : verdictLevel === 'CAUTION'
          ? 'เฝ้าระวัง — ควรรอจังหวะที่เหมาะสมกว่า'
          : 'ไม่แนะนำให้ใส่ปุ๋ยในขณะนี้';

    const recommendationNote =
      verdictLevel === 'APPLY_NOW'
        ? 'AI ประเมินว่าปัจจัยฝน ค่า pH ความชื้นดิน และสภาพอากาศเอื้ออำนวยต่อการดูดซึมธาตุอาหารเต็มที่'
        : verdictLevel === 'CAUTION'
          ? 'มีบางปัจจัยยังไม่เหมาะสมเต็มที่ ควรปรับปรุงสภาพดินหรือรอช่วงอากาศ/ความชื้นที่สมดุลก่อน'
          : 'ความเสี่ยงต่อการสูญเสียปุ๋ยสูง (ฝนชะล้าง / ดินไม่พร้อม) แนะนำให้เลื่อนกำหนดการใส่ปุ๋ยออกไปก่อน';

    const recommendedTiming =
      verdictLevel === 'APPLY_NOW'
        ? 'ช่วงเช้า 06:00 - 09:30 น. หรือช่วงเย็น 16:00 - 18:00 น.'
        : heavyRain
          ? 'รอหลังฝนหยุดและดินระบายน้ำจนความชื้นอยู่ที่ 45 - 70%'
          : 'รอปรับปรุงค่า pH (5.5 - 6.5) และความชื้นดิน (45 - 70%) ให้เข้าเกณฑ์ก่อน';

    const timeWindows: FertilizerAdvisory['timeWindows'] = [
      {
        windowLabel: '06:00 - 09:30 น.',
        periodTh: 'ช่วงเช้าตรู่ (แนะนำ)',
        status: heavyRain || moisture < 38 || ph < 5.0 ? 'avoid' : 'recommended',
        statusLabel: heavyRain || moisture < 38 || ph < 5.0 ? 'ไม่ควรใส่' : 'ช่วงที่ควรใส่',
        reason: heavyRain
          ? 'มีฝนตก/เสี่ยงฝนชะล้างสูง ควรเลื่อนออกไปก่อน'
          : 'อุณหภูมิต่ำ แดดอ่อน ลมสงบ ลดการระเหิดและรากดูดซึมได้ดีที่สุด'
      },
      {
        windowLabel: '10:30 - 15:30 น.',
        periodTh: 'ช่วงสาย - บ่ายแดดจัด',
        status: 'avoid',
        statusLabel: 'ช่วงที่ไม่น่าใส่',
        reason: `แดดจัดและอุณหภูมิสูง (ปัจจุบัน ${temp}°C) ปุ๋ยไนโตรเจนระเหิดสูญเสียง่ายและคนงานทำงานลำบาก`
      },
      {
        windowLabel: '16:00 - 18:00 น.',
        periodTh: 'ช่วงเย็นหลังแดดร่ม',
        status: heavyRain ? 'avoid' : temp > 34 ? 'caution' : 'recommended',
        statusLabel: heavyRain ? 'ไม่ควรใส่' : temp > 34 ? 'เฝ้าระวัง' : 'ช่วงที่ควรใส่',
        reason: heavyRain
          ? 'เสี่ยงฝนตกช่วงเย็น/ค่ำ ทำให้ปุ๋ยถูกชะล้าง'
          : 'แสงแดดอ่อนลง ความชื้นอากาศเริ่มสูงขึ้น เหมาะสำหรับการหว่านปุ๋ยรอบเย็น'
      },
      {
        windowLabel: 'ช่วงฝนตก / พายุเข้า',
        periodTh: 'ฝนตก > 5 mm หรือโอกาสฝน ≥ 70%',
        status: 'avoid',
        statusLabel: 'ห้ามใส่ปุ๋ย',
        reason: 'น้ำฝนจะชะล้างปุ๋ยไหลบ่าออกนอกแปลง สูญเสียต้นทุนโดยเปล่าประโยชน์'
      }
    ];

    const totalTrees = this.farmService.activeTreesCount();
    const totalAreaRai = this.farmService.activeAreaRai();
    const isRainFed = this.farmWaterMode() === 'rain_fed';

    const soilN = sensors.find(s => s.type === 'soil_n')?.value ?? 42;
    const soilP = sensors.find(s => s.type === 'soil_p')?.value ?? 28;
    const soilK = sensors.find(s => s.type === 'soil_k')?.value ?? 115;

    let npkStatusTh = 'ธาตุอาหารหลัก N-P-K อยู่ในเกณฑ์สมดุล';
    if (soilN < 30 || soilP < 20 || soilK < 80) {
      const lowParts: string[] = [];
      if (soilN < 30) lowParts.push('N ต่ำ');
      if (soilP < 20) lowParts.push('P ต่ำ');
      if (soilK < 80) lowParts.push('K ต่ำ');
      npkStatusTh = `ตรวจพบธาตุอาหารต่ำ (${lowParts.join(', ')}) ควรวางแผนบำรุงในรอบถัดไป`;
    }

    // AI Dosage & Schedule Plan (Simulated Estimate based on tree count & soil readiness)
    const dosePerTreeKg = verdictLevel === 'APPLY_NOW' ? 1.5 : 1.2;
    const totalGardenKg = Math.round(totalTrees * dosePerTreeKg);

    let roundsPerDay = 1;
    let roundsPerDayLabel = isRainFed
      ? '1 รอบ/วัน (หว่านช่วงเช้า/ก่อนฝนโปรย)'
      : '1 รอบ/วัน (ช่วงเช้า 06:00 - 09:30 น.)';
    if (verdictLevel === 'DO_NOT_APPLY') {
      roundsPerDay = 0;
      roundsPerDayLabel = 'งดใส่ปุ๋ยวันนี้ (0 รอบ/วัน)';
    } else if (!isRainFed && (temp > 32.5 || totalGardenKg >= 2400)) {
      roundsPerDay = 2;
      roundsPerDayLabel = '2 รอบ/วัน (เช้า 06:00-09:00 น. + เย็น 16:00-18:00 น.)';
    }

    const dosePerRoundKg = roundsPerDay > 0 ? Math.round(totalGardenKg / roundsPerDay) : totalGardenKg;
    const daysUntilNext = verdictLevel === 'APPLY_NOW' ? 0 : verdictLevel === 'CAUTION' ? 1 : (heavyRain ? 2 : 3);
    const recommendedDateTh =
      daysUntilNext === 0
        ? `วันนี้ (${this.formatThaiDateOffset(0)})`
        : daysUntilNext === 1
          ? `พรุ่งนี้ (${this.formatThaiDateOffset(1)})`
          : `เลื่อนไปวันที่ ${this.formatThaiDateOffset(daysUntilNext)}`;

    const schedulePlan = {
      recommendedDateTh,
      daysUntilNext,
      roundsPerDay,
      roundsPerDayLabel,
      dosePerTreeKg,
      totalGardenKg,
      dosePerRoundKg,
      doseNote: totalTrees > 0
        ? `ประเมินจากปาล์ม ${totalTrees.toLocaleString()} ต้น (${totalAreaRai} ไร่) • ${isRainFed ? 'โหมดอาศัยน้ำฝน' : 'โหมดมีระบบน้ำ'}`
        : 'ยังไม่มีข้อมูลแปลงสวน — เพิ่มแปลงในเมนู "จัดการแปลงสวน" เพื่อคำนวณปริมาณรวม'
    };

    // Fertilizer Break-Even & ROI Analysis vs Current Palm Price
    const palmPricePerKg = this.productionService.referencePalmPrice();
    const fertCostPerKg = this.fertilizerCostPerKg();
    const totalFertilizerCostBaht = Math.round(totalGardenKg * fertCostPerKg);
    // Simulated expected FFB yield boost (~6.5 kg extra FFB/tree/cycle when applied at optimal readiness)
    const yieldBoostPerTree = verdictLevel === 'APPLY_NOW' ? 7.0 : verdictLevel === 'CAUTION' ? 5.2 : 3.0;
    const expectedYieldGainKg = Math.round(totalTrees * yieldBoostPerTree);
    const expectedRevenueGainBaht = Math.round(expectedYieldGainKg * palmPricePerKg);
    const breakEvenKgNeeded = palmPricePerKg > 0 ? Math.ceil(totalFertilizerCostBaht / palmPricePerKg) : 0;
    const netProfitGainBaht = expectedRevenueGainBaht - totalFertilizerCostBaht;
    const roiPercent = totalFertilizerCostBaht > 0
      ? Number((((expectedRevenueGainBaht - totalFertilizerCostBaht) / totalFertilizerCostBaht) * 100).toFixed(1))
      : 0;

    const roiAnalysis = {
      palmPricePerKg,
      fertilizerCostPerKg: fertCostPerKg,
      totalFertilizerCostBaht,
      expectedYieldGainKg,
      expectedRevenueGainBaht,
      breakEvenKgNeeded,
      netProfitGainBaht,
      roiPercent,
      verdictTh: netProfitGainBaht > 0
        ? `คุ้มทุน! ต้องการผลผลิตเพิ่มเพียง ${breakEvenKgNeeded.toLocaleString()} กก. เพื่อคืนทุนค่าปุ๋ย (คาดกำไรสุทธิ +฿${netProfitGainBaht.toLocaleString()})`
        : 'ต้นทุนปุ๋ยสูงเมื่อเทียบราคาปาล์ม แนะนำใส่เฉพาะจุดที่ NPK ต่ำเพื่อลดต้นทุน'
    };

    return {
      canFertilize,
      readinessScore,
      verdictLevel,
      statusText,
      isRainFedMode: isRainFed,
      soilNpk: {
        n: soilN,
        p: soilP,
        k: soilK,
        statusTh: npkStatusTh
      },
      conditionAnalysis: {
        soilMoistureStatus,
        soilPhStatus,
        rainRiskStatus
      },
      factors: [
        {
          id: 'rain',
          label: 'ปริมาณฝน & โอกาสฝนตก',
          icon: 'rainy',
          valueText: `${rain} mm (${rainProb}%)`,
          status: rainStatus,
          score: rainScore,
          maxScore: 35,
          detail: rainRiskStatus
        },
        {
          id: 'ph',
          label: 'ค่าความเป็นกรด-ด่าง (pH)',
          icon: 'science',
          valueText: `${ph} pH`,
          status: phStatus,
          score: phScore,
          maxScore: 25,
          detail: soilPhStatus
        },
        {
          id: 'moisture',
          label: 'ความชื้นในดิน',
          icon: 'water_drop',
          valueText: `${moisture}%`,
          status: moistureStatus,
          score: moistureScore,
          maxScore: 25,
          detail: soilMoistureStatus
        },
        {
          id: 'weather',
          label: 'อุณหภูมิ & ความชื้นอากาศ',
          icon: 'thermostat',
          valueText: `${temp}°C / ${humidity}%`,
          status: weatherStatus,
          score: weatherScore,
          maxScore: 15,
          detail: weatherDetail
        }
      ],
      timeWindows,
      schedulePlan,
      roiAnalysis,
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
      localStorage.setItem(this.getWaterKey(), JSON.stringify(this.wateringLogsSignal()));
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
      localStorage.setItem(this.getFertKey(), JSON.stringify(this.fertilizerLogsSignal()));
    } catch (e) { console.error(e); }
  }
}
