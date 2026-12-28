import { Injectable, signal, computed, effect } from '@angular/core';
import { 
  SensorItem, 
  SensorReadingHistory, 
  SimulationConfig, 
  IoTTelemetryPayload, 
  SensorType 
} from '../models/sensor.model';
import { NotificationService } from './notification.service';
import { ToastService } from './toast.service';

@Injectable({
  providedIn: 'root'
})
export class SensorSimulationService {
  // Simulation Configuration Signal
  public readonly config = signal<SimulationConfig>({
    isRunning: true,
    intervalSeconds: 3,
    mode: 'simulation',
    rainSimulationActive: false,
    droughtSimulationActive: false,
    manualOverride: false,
    overrideValues: {}
  });

  // Current Sensors List Signal
  public readonly sensors = signal<SensorItem[]>([
    {
      id: 'sensor-soil-moisture-01',
      name: 'Soil Moisture Sensor',
      nameTh: 'เซนเซอร์ความชื้นในดิน',
      type: 'soil_moisture',
      value: 48.5,
      unit: '%',
      status: 'normal',
      lastUpdated: new Date().toISOString(),
      minThreshold: 35.0,
      maxThreshold: 75.0,
      batteryLevel: 94,
      signalRssi: -65,
      online: true,
      icon: 'water_drop',
      description: 'ตรวจวัดระดับความชื้นในดินระดับความลึก 30 ซม. (บริเวณรากปาล์ม)',
      trend: 'stable',
      change24h: -1.8
    },
    {
      id: 'sensor-soil-ph-01',
      name: 'Soil pH Sensor',
      nameTh: 'เซนเซอร์ค่าความเป็นกรด-ด่าง (pH)',
      type: 'soil_ph',
      value: 6.2,
      unit: 'pH',
      status: 'normal',
      lastUpdated: new Date().toISOString(),
      minThreshold: 5.5,
      maxThreshold: 6.8,
      batteryLevel: 88,
      signalRssi: -71,
      online: true,
      icon: 'science',
      description: 'วัดค่ากรด-ด่างในดินเพื่อประเมินความพร้อมในการดูดซึมธาตุอาหารและใส่ปุ๋ย',
      trend: 'stable',
      change24h: 0.1
    },
    {
      id: 'sensor-rain-gauge-01',
      name: 'Tipping Bucket Rain Gauge',
      nameTh: 'เซนเซอร์วัดปริมาณน้ำฝน',
      type: 'rainfall',
      value: 0.0,
      unit: 'mm',
      status: 'normal',
      lastUpdated: new Date().toISOString(),
      minThreshold: 0,
      maxThreshold: 60,
      batteryLevel: 98,
      signalRssi: -58,
      online: true,
      icon: 'rainy',
      description: 'ตรวจวัดปริมาณน้ำฝนสะสมแบบถ้วยกระดก (Tipping Bucket) 24 ชั่วโมง',
      trend: 'stable',
      change24h: 0.0
    },
    {
      id: 'sensor-temp-01',
      name: 'Ambient Temperature Sensor',
      nameTh: 'เซนเซอร์อุณหภูมิอากาศ',
      type: 'temperature',
      value: 31.4,
      unit: '°C',
      status: 'normal',
      lastUpdated: new Date().toISOString(),
      minThreshold: 22.0,
      maxThreshold: 36.0,
      batteryLevel: 91,
      signalRssi: -62,
      online: true,
      icon: 'device_thermostat',
      description: 'ตรวจวัดอุณหภูมิบรรยากาศรอบแปลงปลูกเพื่อวิเคราะห์อัตราการคายน้ำ',
      trend: 'up',
      change24h: 2.1
    },
    {
      id: 'sensor-humidity-01',
      name: 'Relative Humidity Sensor',
      nameTh: 'เซนเซอร์ความชื้นสัมพัทธ์ในอากาศ',
      type: 'humidity',
      value: 68.2,
      unit: '%',
      status: 'normal',
      lastUpdated: new Date().toISOString(),
      minThreshold: 50.0,
      maxThreshold: 90.0,
      batteryLevel: 91,
      signalRssi: -62,
      online: true,
      icon: 'air',
      description: 'วัดความชื้นสัมพัทธ์ในบรรยากาศ (RH) บ่งชี้ความชุ่มชื้นในสวน',
      trend: 'down',
      change24h: -4.5
    },
    {
      id: 'sensor-soil-n-01',
      name: 'Soil Nitrogen (N) Sensor',
      nameTh: 'เซนเซอร์ธาตุอาหารไนโตรเจน (N)',
      type: 'soil_n',
      value: 42,
      unit: 'mg/kg',
      status: 'normal',
      lastUpdated: new Date().toISOString(),
      minThreshold: 30,
      maxThreshold: 80,
      batteryLevel: 89,
      signalRssi: -67,
      online: true,
      icon: 'compost',
      description: 'ตรวจวัดปริมาณไนโตรเจน (N) ในดิน ช่วยเร่งการเจริญเติบโตของทางใบและลำต้นปาล์ม',
      trend: 'stable',
      change24h: -1.0
    },
    {
      id: 'sensor-soil-p-01',
      name: 'Soil Phosphorus (P) Sensor',
      nameTh: 'เซนเซอร์ธาตุอาหารฟอสฟอรัส (P)',
      type: 'soil_p',
      value: 28,
      unit: 'mg/kg',
      status: 'normal',
      lastUpdated: new Date().toISOString(),
      minThreshold: 20,
      maxThreshold: 60,
      batteryLevel: 89,
      signalRssi: -67,
      online: true,
      icon: 'grass',
      description: 'ตรวจวัดปริมาณฟอสฟอรัส (P) ในดิน ส่งเสริมระบบรากและการออกดอกติดผล',
      trend: 'stable',
      change24h: 0.0
    },
    {
      id: 'sensor-soil-k-01',
      name: 'Soil Potassium (K) Sensor',
      nameTh: 'เซนเซอร์ธาตุอาหารโพแทสเซียม (K)',
      type: 'soil_k',
      value: 115,
      unit: 'mg/kg',
      status: 'normal',
      lastUpdated: new Date().toISOString(),
      minThreshold: 80,
      maxThreshold: 200,
      batteryLevel: 89,
      signalRssi: -67,
      online: true,
      icon: 'energy_savings_leaf',
      description: 'ตรวจวัดปริมาณโพแทสเซียม (K) ในดิน เพิ่มน้ำหนักทะลายและเปอร์เซ็นต์น้ำมันปาล์ม',
      trend: 'down',
      change24h: -3.0
    }
  ]);

  // Historical 24h Sensor Readings Signal
  public readonly history = signal<SensorReadingHistory[]>([]);

  // Simulation Timer Reference
  private timerId: any = null;

  // Selected Sensor for Detail Modal
  public readonly selectedSensor = signal<SensorItem | null>(null);

  constructor(
    private notificationService: NotificationService,
    private toastService: ToastService
  ) {
    this.generateInitial24hHistory();
    this.startSimulation();
  }

  // --- Initialize 24-Hour Realistic History ---
  private generateInitial24hHistory() {
    const records: SensorReadingHistory[] = [];
    const now = new Date();

    // Start 24 hours ago
    for (let i = 23; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 3600 * 1000);
      const hour = d.getHours();
      const timeLabel = `${hour.toString().padStart(2, '0')}:00`;

      // Diurnal cycle:
      // Noon (12:00 - 15:00) has peak temp (33-35°C) and lower humidity (55-65%)
      // Night (02:00 - 06:00) has low temp (24-26°C) and higher humidity (80-92%)
      const isDaytime = hour >= 6 && hour <= 18;
      const diurnalFactor = Math.sin(((hour - 6) / 12) * Math.PI); // -1 to 1

      const temp = Number((28.5 + (isDaytime ? diurnalFactor * 5.0 : -2.5) + (Math.random() * 0.8 - 0.4)).toFixed(1));
      const hum = Number((75.0 - (isDaytime ? diurnalFactor * 16.0 : -8.0) + (Math.random() * 2.0 - 1.0)).toFixed(1));
      
      // Soil moisture changes gradually
      // Slight dry down during midday heat, slight evening stabilization
      const baseMoisture = 52.0 - (23 - i) * 0.25; 
      const moisture = Number(Math.max(38, Math.min(65, baseMoisture + (Math.random() * 1.2 - 0.6))).toFixed(1));
      
      // Soil pH remains between 5.9 and 6.4
      const ph = Number((6.15 + (Math.random() * 0.2 - 0.1)).toFixed(2));

      // Rainfall: an afternoon shower 4 hours ago for realism
      let rain = 0;
      if (i === 4) rain = 8.5;
      if (i === 3) rain = 3.2;

      records.push({
        timestamp: d.toISOString(),
        timeLabel,
        soilMoisture: moisture,
        soilPh: ph,
        rainfall: rain,
        temperature: temp,
        humidity: hum
      });
    }

    this.history.set(records);
  }

  // --- Real-time Tick Loop ---
  public startSimulation() {
    if (this.timerId) {
      clearInterval(this.timerId);
    }

    this.config.update(c => ({ ...c, isRunning: true }));
    const intervalMs = Math.max(1000, this.config().intervalSeconds * 1000);

    this.timerId = setInterval(() => {
      if (this.config().isRunning) {
        this.performSimulationTick();
      }
    }, intervalMs);
  }

  public stopSimulation() {
    this.config.update(c => ({ ...c, isRunning: false }));
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  public resetSimulation() {
    this.config.set({
      isRunning: true,
      intervalSeconds: 3,
      mode: 'simulation',
      rainSimulationActive: false,
      droughtSimulationActive: false,
      manualOverride: false,
      overrideValues: {}
    });

    this.sensors.set([
      {
        id: 'sensor-soil-moisture-01',
        name: 'Soil Moisture Sensor',
        nameTh: 'เซนเซอร์ความชื้นในดิน',
        type: 'soil_moisture',
        value: 48.5,
        unit: '%',
        status: 'normal',
        lastUpdated: new Date().toISOString(),
        minThreshold: 35.0,
        maxThreshold: 75.0,
        batteryLevel: 94,
        signalRssi: -65,
        online: true,
        icon: 'water_drop',
        description: 'ตรวจวัดระดับความชื้นในดินระดับความลึก 30 ซม. (บริเวณรากปาล์ม)',
        trend: 'stable',
        change24h: -1.8
      },
      {
        id: 'sensor-soil-ph-01',
        name: 'Soil pH Sensor',
        nameTh: 'เซนเซอร์ค่าความเป็นกรด-ด่าง (pH)',
        type: 'soil_ph',
        value: 6.2,
        unit: 'pH',
        status: 'normal',
        lastUpdated: new Date().toISOString(),
        minThreshold: 5.5,
        maxThreshold: 6.8,
        batteryLevel: 88,
        signalRssi: -71,
        online: true,
        icon: 'science',
        description: 'วัดค่ากรด-ด่างในดินเพื่อประเมินความพร้อมในการดูดซึมธาตุอาหารและใส่ปุ๋ย',
        trend: 'stable',
        change24h: 0.1
      },
      {
        id: 'sensor-rain-gauge-01',
        name: 'Tipping Bucket Rain Gauge',
        nameTh: 'เซนเซอร์วัดปริมาณน้ำฝน',
        type: 'rainfall',
        value: 0.0,
        unit: 'mm',
        status: 'normal',
        lastUpdated: new Date().toISOString(),
        minThreshold: 0,
        maxThreshold: 60,
        batteryLevel: 98,
        signalRssi: -58,
        online: true,
        icon: 'rainy',
        description: 'ตรวจวัดปริมาณน้ำฝนสะสมแบบถ้วยกระดก (Tipping Bucket) 24 ชั่วโมง',
        trend: 'stable',
        change24h: 0.0
      },
      {
        id: 'sensor-temp-01',
        name: 'Ambient Temperature Sensor',
        nameTh: 'เซนเซอร์อุณหภูมิอากาศ',
        type: 'temperature',
        value: 31.4,
        unit: '°C',
        status: 'normal',
        lastUpdated: new Date().toISOString(),
        minThreshold: 22.0,
        maxThreshold: 36.0,
        batteryLevel: 91,
        signalRssi: -62,
        online: true,
        icon: 'device_thermostat',
        description: 'ตรวจวัดอุณหภูมิบรรยากาศรอบแปลงปลูกเพื่อวิเคราะห์อัตราการคายน้ำ',
        trend: 'up',
        change24h: 2.1
      },
      {
        id: 'sensor-humidity-01',
        name: 'Relative Humidity Sensor',
        nameTh: 'เซนเซอร์ความชื้นสัมพัทธ์ในอากาศ',
        type: 'humidity',
        value: 68.2,
        unit: '%',
        status: 'normal',
        lastUpdated: new Date().toISOString(),
        minThreshold: 50.0,
        maxThreshold: 90.0,
        batteryLevel: 91,
        signalRssi: -62,
        online: true,
        icon: 'air',
        description: 'วัดความชื้นสัมพัทธ์ในบรรยากาศ (RH) บ่งชี้ความชุ่มชื้นในสวน',
        trend: 'down',
        change24h: -4.5
      },
      {
        id: 'sensor-soil-n-01',
        name: 'Soil Nitrogen (N) Sensor',
        nameTh: 'เซนเซอร์ธาตุอาหารไนโตรเจน (N)',
        type: 'soil_n',
        value: 42,
        unit: 'mg/kg',
        status: 'normal',
        lastUpdated: new Date().toISOString(),
        minThreshold: 30,
        maxThreshold: 80,
        batteryLevel: 89,
        signalRssi: -67,
        online: true,
        icon: 'compost',
        description: 'ตรวจวัดปริมาณไนโตรเจน (N) ในดิน ช่วยเร่งการเจริญเติบโตของทางใบและลำต้นปาล์ม',
        trend: 'stable',
        change24h: -1.0
      },
      {
        id: 'sensor-soil-p-01',
        name: 'Soil Phosphorus (P) Sensor',
        nameTh: 'เซนเซอร์ธาตุอาหารฟอสฟอรัส (P)',
        type: 'soil_p',
        value: 28,
        unit: 'mg/kg',
        status: 'normal',
        lastUpdated: new Date().toISOString(),
        minThreshold: 20,
        maxThreshold: 60,
        batteryLevel: 89,
        signalRssi: -67,
        online: true,
        icon: 'grass',
        description: 'ตรวจวัดปริมาณฟอสฟอรัส (P) ในดิน ส่งเสริมระบบรากและการออกดอกติดผล',
        trend: 'stable',
        change24h: 0.0
      },
      {
        id: 'sensor-soil-k-01',
        name: 'Soil Potassium (K) Sensor',
        nameTh: 'เซนเซอร์ธาตุอาหารโพแทสเซียม (K)',
        type: 'soil_k',
        value: 115,
        unit: 'mg/kg',
        status: 'normal',
        lastUpdated: new Date().toISOString(),
        minThreshold: 80,
        maxThreshold: 200,
        batteryLevel: 89,
        signalRssi: -67,
        online: true,
        icon: 'energy_savings_leaf',
        description: 'ตรวจวัดปริมาณโพแทสเซียม (K) ในดิน เพิ่มน้ำหนักทะลายและเปอร์เซ็นต์น้ำมันปาล์ม',
        trend: 'down',
        change24h: -3.0
      }
    ]);

    this.generateInitial24hHistory();
    this.startSimulation();
    this.toastService.info('รีเซ็ตการจำลอง', 'ค่าเซนเซอร์และประวัติถูกรีเซ็ตเป็นค่าเริ่มต้นเรียบร้อยแล้ว');
  }

  // --- Dynamic Simulation Tick Execution ---
  private performSimulationTick() {
    const currentSensors = [...this.sensors()];
    const cfg = this.config();
    const nowIso = new Date().toISOString();

    let soilMoisture = currentSensors.find(s => s.type === 'soil_moisture')?.value ?? 48.5;
    let soilPh = currentSensors.find(s => s.type === 'soil_ph')?.value ?? 6.2;
    let rainfall = currentSensors.find(s => s.type === 'rainfall')?.value ?? 0.0;
    let temp = currentSensors.find(s => s.type === 'temperature')?.value ?? 31.4;
    let humidity = currentSensors.find(s => s.type === 'humidity')?.value ?? 68.2;
    let soilN = currentSensors.find(s => s.type === 'soil_n')?.value ?? 42;
    let soilP = currentSensors.find(s => s.type === 'soil_p')?.value ?? 28;
    let soilK = currentSensors.find(s => s.type === 'soil_k')?.value ?? 115;

    // Check manual override
    if (cfg.manualOverride && cfg.overrideValues) {
      if (cfg.overrideValues.soilMoisture !== undefined) soilMoisture = cfg.overrideValues.soilMoisture;
      if (cfg.overrideValues.soilPh !== undefined) soilPh = cfg.overrideValues.soilPh;
      if (cfg.overrideValues.rainfall !== undefined) rainfall = cfg.overrideValues.rainfall;
      if (cfg.overrideValues.temperature !== undefined) temp = cfg.overrideValues.temperature;
      if (cfg.overrideValues.humidity !== undefined) humidity = cfg.overrideValues.humidity;
      if (cfg.overrideValues.soilN !== undefined) soilN = cfg.overrideValues.soilN;
      if (cfg.overrideValues.soilP !== undefined) soilP = cfg.overrideValues.soilP;
      if (cfg.overrideValues.soilK !== undefined) soilK = cfg.overrideValues.soilK;
    } else {
      // Dynamic Physical Interactions:
      if (cfg.rainSimulationActive) {
        // Heavy rain event active
        rainfall = Number((rainfall + (0.4 + Math.random() * 0.8)).toFixed(1));
        soilMoisture = Number(Math.min(88, soilMoisture + 0.35 + Math.random() * 0.2).toFixed(1));
        humidity = Number(Math.min(96, humidity + 0.4).toFixed(1));
        temp = Number(Math.max(24.5, temp - 0.15).toFixed(1));
        soilPh = Number(Math.max(5.4, Math.min(6.6, soilPh + (Math.random() * 0.04 - 0.02))).toFixed(2));
      } else if (cfg.droughtSimulationActive) {
        // Drought heatwave active
        rainfall = 0.0;
        soilMoisture = Number(Math.max(18, soilMoisture - 0.35 - Math.random() * 0.2).toFixed(1));
        temp = Number(Math.min(37.8, temp + 0.2).toFixed(1));
        humidity = Number(Math.max(42, humidity - 0.3).toFixed(1));
        soilPh = Number((soilPh + (Math.random() * 0.02 - 0.01)).toFixed(2));
      } else {
        // Natural subtle drift (Brownian noise within bounds)
        // Slight fluctuation
        const dM = (Math.random() * 0.4 - 0.22); // slight downward dry tendency
        soilMoisture = Number(Math.max(25, Math.min(80, soilMoisture + dM)).toFixed(1));

        const dPh = (Math.random() * 0.04 - 0.02);
        soilPh = Number(Math.max(4.8, Math.min(7.8, soilPh + dPh)).toFixed(2));

        const dTemp = (Math.random() * 0.3 - 0.15);
        temp = Number(Math.max(22.0, Math.min(36.5, temp + dTemp)).toFixed(1));

        // Humidity inversely relates slightly with temp
        const dHum = -dTemp * 1.5 + (Math.random() * 0.4 - 0.2);
        humidity = Number(Math.max(45.0, Math.min(95.0, humidity + dHum)).toFixed(1));

        // Rain is 0 in normal dry ticks, occasionally 0.1 or keep existing
        if (rainfall > 0 && Math.random() > 0.8) {
          rainfall = Number(Math.max(0, rainfall - 0.2).toFixed(1));
        }
      }
    }

    // Determine Statuses
    const updatedSensors: SensorItem[] = currentSensors.map(sensor => {
      let val = sensor.value;
      let status: 'normal' | 'warning' | 'critical' = 'normal';
      let trend: 'up' | 'down' | 'stable' = sensor.trend;

      if (sensor.type === 'soil_moisture') {
        val = soilMoisture;
        if (val < sensor.minThreshold) {
          status = val < 28 ? 'critical' : 'warning';
        } else if (val > sensor.maxThreshold) {
          status = 'warning';
        }
        trend = val > sensor.value ? 'up' : val < sensor.value ? 'down' : 'stable';
      } else if (sensor.type === 'soil_ph') {
        val = soilPh;
        if (val < sensor.minThreshold || val > sensor.maxThreshold) {
          status = val < 5.0 || val > 7.5 ? 'critical' : 'warning';
        }
        trend = val > sensor.value ? 'up' : val < sensor.value ? 'down' : 'stable';
      } else if (sensor.type === 'rainfall') {
        val = rainfall;
        if (val > 45) status = 'warning';
        trend = val > sensor.value ? 'up' : val < sensor.value ? 'down' : 'stable';
      } else if (sensor.type === 'temperature') {
        val = temp;
        if (val > sensor.maxThreshold || val < sensor.minThreshold) {
          status = val > 36.5 ? 'critical' : 'warning';
        }
        trend = val > sensor.value ? 'up' : val < sensor.value ? 'down' : 'stable';
      } else if (sensor.type === 'humidity') {
        val = humidity;
        if (val < sensor.minThreshold) status = 'warning';
        trend = val > sensor.value ? 'up' : val < sensor.value ? 'down' : 'stable';
      } else if (sensor.type === 'soil_n') {
        if (!cfg.manualOverride) {
          soilN = Number(Math.max(15, Math.min(95, soilN + (Math.random() * 0.8 - 0.42))).toFixed(1));
        }
        val = soilN;
        if (val < sensor.minThreshold) status = val < 20 ? 'critical' : 'warning';
        trend = val > sensor.value ? 'up' : val < sensor.value ? 'down' : 'stable';
      } else if (sensor.type === 'soil_p') {
        if (!cfg.manualOverride) {
          soilP = Number(Math.max(10, Math.min(70, soilP + (Math.random() * 0.6 - 0.3))).toFixed(1));
        }
        val = soilP;
        if (val < sensor.minThreshold) status = val < 15 ? 'critical' : 'warning';
        trend = val > sensor.value ? 'up' : val < sensor.value ? 'down' : 'stable';
      } else if (sensor.type === 'soil_k') {
        if (!cfg.manualOverride) {
          soilK = Number(Math.max(50, Math.min(220, soilK + (Math.random() * 1.4 - 0.72))).toFixed(1));
        }
        val = soilK;
        if (val < sensor.minThreshold) status = val < 65 ? 'critical' : 'warning';
        trend = val > sensor.value ? 'up' : val < sensor.value ? 'down' : 'stable';
      }

      // Check battery slight drain simulation
      const battery = Math.max(15, sensor.batteryLevel - (Math.random() < 0.01 ? 1 : 0));
      const rssi = -60 - Math.floor(Math.random() * 12);

      return {
        ...sensor,
        value: val,
        status,
        trend,
        batteryLevel: battery,
        signalRssi: rssi,
        lastUpdated: nowIso
      };
    });

    this.sensors.set(updatedSensors);

    // Update history array: keep last 30 data points
    const now = new Date();
    const timeLabel = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')}`;

    this.history.update(hist => {
      const newPoint: SensorReadingHistory = {
        timestamp: nowIso,
        timeLabel,
        soilMoisture,
        soilPh,
        rainfall,
        temperature: temp,
        humidity
      };
      const trimmed = hist.length >= 36 ? hist.slice(hist.length - 35) : hist;
      return [...trimmed, newPoint];
    });

    // Check critical thresholds to trigger system notifications
    if (soilMoisture < 32) {
      this.notificationService.addNotification({
        type: 'moisture_low',
        severity: 'danger',
        title: 'วิกฤต: ความชื้นในดินลดลงเหลือ ' + soilMoisture + '%',
        message: 'ระดับความชื้นต่ำกว่าเกณฑ์วิกฤต (32%) เสี่ยงต่อการชะงักการเจริญเติบโตของทางใบและผลปาล์ม',
        linkRoute: '/water-fertilizer',
        badgeLabel: 'ดินแล้งจัด'
      });
    }

    if (soilPh < 5.0) {
      this.notificationService.addNotification({
        type: 'ph_alert',
        severity: 'warning',
        title: 'แจ้งเตือน: ค่า pH ดินมีความเป็นกรดจัด (' + soilPh + ')',
        message: 'ความเป็นกรดสูงอาจลดประสิทธิภาพการดูดซึมปุ๋ยไนโตรเจนและฟอสฟอรัส พิจารณาปรับปรุงดินด้วยโดโลไมท์',
        linkRoute: '/water-fertilizer',
        badgeLabel: 'ดินกรด'
      });
    }

    // Update selectedSensor if open in modal
    if (this.selectedSensor()) {
      const match = updatedSensors.find(s => s.id === this.selectedSensor()?.id);
      if (match) this.selectedSensor.set(match);
    }
  }

  // --- Quick Simulation Controls ---
  public toggleRainSimulation() {
    const nextState = !this.config().rainSimulationActive;
    this.config.update(c => ({
      ...c,
      rainSimulationActive: nextState,
      droughtSimulationActive: false
    }));

    if (nextState) {
      this.toastService.warning('จำลองพายุฝน', 'เปิดโหมดฝนตกชุก ปริมาณน้ำฝนและความชื้นจะเพิ่มขึ้นอย่างต่อเนื่อง');
    } else {
      this.toastService.info('ฝนหยุดตก', 'กลับสู่สภาวะสภาพอากาศปกติ');
    }
  }

  public toggleDroughtSimulation() {
    const nextState = !this.config().droughtSimulationActive;
    this.config.update(c => ({
      ...c,
      droughtSimulationActive: nextState,
      rainSimulationActive: false
    }));

    if (nextState) {
      this.toastService.warning('จำลองสภาพแล้งจัด', 'เปิดโหมดความร้อนสูง อุณหภูมิพุ่งสูงและความชื้นในดินจะลดลงรวดเร็ว');
    } else {
      this.toastService.info('ยกเลิกภาวะแล้ง', 'กลับสู่สภาวะปกติ');
    }
  }

  public setManualOverride(values: Partial<SimulationConfig['overrideValues']>) {
    this.config.update(c => ({
      ...c,
      manualOverride: true,
      overrideValues: { ...c.overrideValues, ...values }
    }));
    this.performSimulationTick();
  }

  public clearManualOverride() {
    this.config.update(c => ({
      ...c,
      manualOverride: false,
      overrideValues: {}
    }));
    this.performSimulationTick();
    this.toastService.info('กลับสู่โหมดจำลองอัตโนมัติ', 'ระบบกำลังอัปเดตค่าจากเซนเซอร์จำลองตามปกติ');
  }

  public setIntervalSpeed(seconds: number) {
    this.config.update(c => ({ ...c, intervalSeconds: seconds }));
    if (this.config().isRunning) {
      this.startSimulation();
    }
  }

  public openSensorDetail(sensor: SensorItem) {
    this.selectedSensor.set(sensor);
  }

  public closeSensorDetail() {
    this.selectedSensor.set(null);
  }

  // --- Export Telemetry Payload (For Future ESP32 REST Mock) ---
  public getLatestTelemetryPayload(): IoTTelemetryPayload {
    const sensors = this.sensors();
    return {
      device_id: 'ESP32-PALM-001',
      soil_moisture: sensors.find(s => s.type === 'soil_moisture')?.value ?? 45.0,
      soil_ph: sensors.find(s => s.type === 'soil_ph')?.value ?? 6.2,
      rainfall: sensors.find(s => s.type === 'rainfall')?.value ?? 0.0,
      temperature: sensors.find(s => s.type === 'temperature')?.value ?? 31.0,
      humidity: sensors.find(s => s.type === 'humidity')?.value ?? 68.0,
      source: 'simulation',
      timestamp: new Date().toISOString()
    };
  }
}
