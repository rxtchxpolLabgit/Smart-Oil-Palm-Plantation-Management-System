import { Injectable, signal, computed } from '@angular/core';
import { 
  ModelAlgorithm, 
  ModelMetrics, 
  PredictionHourlyStep, 
  ModelComparisonData, 
  AIPredictionState 
} from '../models/ai-prediction.model';
import { SensorSimulationService } from './sensor-simulation.service';

@Injectable({
  providedIn: 'root'
})
export class AiPredictionService {
  public readonly selectedAlgorithm = signal<ModelAlgorithm>('gradient_boosting');
  public readonly selectedDataSource = signal<'model_a_iot' | 'model_b_weather'>('model_b_weather');

  // Benchmark Comparison Metrics between algorithms and Model A vs Model B
  public readonly comparisons: Record<ModelAlgorithm, ModelComparisonData> = {
    linear_regression: {
      algorithm: 'linear_regression',
      algorithmName: 'Linear Regression (Baseline OLS)',
      modelA_IoTOnly: {
        mae: 2.85,
        rmse: 3.42,
        r2: 0.812,
        latencyMs: 1.2
      },
      modelB_IoTPlusWeather: {
        mae: 2.15,
        rmse: 2.78,
        r2: 0.875,
        latencyMs: 1.8
      },
      featureImportance: [
        { feature: 'Soil Moisture (t-1)', importance: 0.52 },
        { feature: 'Ambient Temp', importance: 0.22 },
        { feature: 'Humidity RH', importance: 0.16 },
        { feature: 'Rain Probability', importance: 0.10 }
      ]
    },
    random_forest: {
      algorithm: 'random_forest',
      algorithmName: 'Random Forest Regressor (100 Trees)',
      modelA_IoTOnly: {
        mae: 1.64,
        rmse: 2.12,
        r2: 0.918,
        latencyMs: 8.5
      },
      modelB_IoTPlusWeather: {
        mae: 1.18,
        rmse: 1.54,
        r2: 0.952,
        latencyMs: 11.2
      },
      featureImportance: [
        { feature: 'Soil Moisture (t-1)', importance: 0.41 },
        { feature: 'Vapor Pressure Deficit', importance: 0.23 },
        { feature: 'Forecast Rainfall (mm)', importance: 0.18 },
        { feature: 'Soil pH & Temp', importance: 0.18 }
      ]
    },
    gradient_boosting: {
      algorithm: 'gradient_boosting',
      algorithmName: 'Gradient Boosting Regression (LightGBM/XGBoost)',
      modelA_IoTOnly: {
        mae: 1.42,
        rmse: 1.85,
        r2: 0.936,
        latencyMs: 4.8
      },
      modelB_IoTPlusWeather: {
        mae: 0.94,
        rmse: 1.28,
        r2: 0.971,
        latencyMs: 6.4
      },
      featureImportance: [
        { feature: 'Historical Moisture Lag', importance: 0.38 },
        { feature: 'Rain Probability (PoP)', importance: 0.26 },
        { feature: 'Solar Radiation / Temp', importance: 0.21 },
        { feature: 'Relative Humidity', importance: 0.15 }
      ]
    }
  };

  constructor(private sensorSim: SensorSimulationService) {}

  // Compute 6-Hour Forecast based on current sensor state & selected algorithm
  public getPredictionState(): AIPredictionState {
    const sensors = this.sensorSim.sensors();
    const moistureSensor = sensors.find(s => s.type === 'soil_moisture');
    const phSensor = sensors.find(s => s.type === 'soil_ph');
    const tempSensor = sensors.find(s => s.type === 'temperature');
    const rainSensor = sensors.find(s => s.type === 'rainfall');

    const currentMoisture = moistureSensor?.value ?? 48.5;
    const currentPh = phSensor?.value ?? 6.2;
    const currentTemp = tempSensor?.value ?? 31.4;
    const currentRain = rainSensor?.value ?? 0.0;

    const algo = this.selectedAlgorithm();
    const dataSource = this.selectedDataSource();
    const now = new Date();

    // Algorithm factor adjustments
    let accuracyMultiplier = 1.0;
    if (algo === 'linear_regression') accuracyMultiplier = 1.6;
    if (algo === 'random_forest') accuracyMultiplier = 1.15;
    if (algo === 'gradient_boosting') accuracyMultiplier = 0.95;

    // Environmental dry-down slope:
    // Hot day: -1.2% to -1.8% per hour
    // Rainy day: +0.8% to +3.0% per hour
    const isRaining = currentRain > 1.0 || this.sensorSim.config().rainSimulationActive;
    const baseSlopePerHour = isRaining ? 1.8 : -(0.6 + (currentTemp > 32 ? 0.7 : 0.3));

    const forecastSteps: PredictionHourlyStep[] = [];
    let runningMoisture = currentMoisture;

    for (let i = 1; i <= 6; i++) {
      const stepTime = new Date(now.getTime() + i * 3600 * 1000);
      const timeLabel = `${stepTime.getHours().toString().padStart(2, '0')}:00`;

      // Weather influence if Model B
      let weatherAdjustment = 0;
      let weatherFactorText = 'สภาวะแห้งตัวตามธรรมชาติ อุณหภูมิเฉลี่ย 31°C';

      if (dataSource === 'model_b_weather') {
        if (isRaining) {
          weatherAdjustment = 1.2 * (6 - i) / 5;
          weatherFactorText = 'อิทธิพลกลุ่มฝนสะสม ดินดูดซับน้ำเพิ่มขึ้น';
        } else if (i >= 4) {
          weatherAdjustment = 0.3; // night cooling slowing evaporation
          weatherFactorText = 'ยามค่ำคืนอัตราการคายน้ำลดลง ความชื้นเริ่มทรงตัว';
        } else {
          weatherFactorText = 'แสงแดดช่วงบ่ายเร่งการระเหยของผิวดิน';
        }
      } else {
        weatherFactorText = 'วิเคราะห์จากค่าเซนเซอร์ความชื้นและอุณหภูมิปัจจุบันเท่านั้น';
      }

      runningMoisture = runningMoisture + baseSlopePerHour + weatherAdjustment;
      runningMoisture = Math.max(15, Math.min(85, runningMoisture));

      const confidenceRange = 1.2 * i * accuracyMultiplier;

      forecastSteps.push({
        hourOffset: i,
        timeLabel,
        predictedMoisture: Number(runningMoisture.toFixed(1)),
        actualMoisture: i === 1 ? currentMoisture : undefined,
        confidenceLower: Number(Math.max(10, runningMoisture - confidenceRange).toFixed(1)),
        confidenceUpper: Number(Math.min(95, runningMoisture + confidenceRange).toFixed(1)),
        weatherFactor: weatherFactorText
      });
    }

    // Trend analysis
    const endMoisture = forecastSteps[5].predictedMoisture;
    const diff = endMoisture - currentMoisture;
    const overallTrend: 'decreasing' | 'increasing' | 'stable' = 
      diff < -1.5 ? 'decreasing' : diff > 1.5 ? 'increasing' : 'stable';
    
    const trendRatePerHour = Number((diff / 6).toFixed(2));

    // Hours until critical (< 40%)
    let expectedDryOutHour = -1;
    if (diff < 0) {
      for (const step of forecastSteps) {
        if (step.predictedMoisture < 40) {
          expectedDryOutHour = step.hourOffset;
          break;
        }
      }
    }

    // Watering recommendation
    let wateringAdvice = '';
    if (currentMoisture < 42 || expectedDryOutHour > 0) {
      wateringAdvice = `ความชื้นในดินมีแนวโน้มลดลง (${trendRatePerHour}%/ชม.) คาดว่าจะลดต่ำกว่าเกณฑ์ 40% ในอีก ${expectedDryOutHour > 0 ? expectedDryOutHour : 3} ชั่วโมง แนะนำให้เปิดน้ำสปริงเกอร์รอบโคนช่วง 06:00 - 08:00 น. หรือช่วงเย็น`;
    } else if (isRaining || currentMoisture > 65) {
      wateringAdvice = 'ดินมีความชื้นเพียงพอจากฝนและน้ำใต้ดิน ไม่มีความจำเป็นต้องให้น้ำในระยะ 24 ชั่วโมงนี้ เพื่อป้องกันเชื้อราที่โคนต้น';
    } else {
      wateringAdvice = 'ระดับความชื้นในดินอยู่ในเกณฑ์สมดุล (45% - 60%) เหมาะสมต่อการดูดซึมธาตุอาหาร ไม่จำเป็นต้องให้น้ำเพิ่มเติมในขณะนี้';
    }

    return {
      currentMoisture,
      currentPh,
      selectedAlgorithm: algo,
      selectedDataSource: dataSource,
      forecast6Hours: forecastSteps,
      overallTrend,
      trendRatePerHour,
      expectedDryOutHour,
      wateringAdvice,
      isSimulatedDemoNotice: 'การคาดการณ์นี้เป็นแบบ Demo / Simulation เพื่อสาธิตระบบ ก่อนเชื่อมต่อโมเดล Machine Learning จริงในสภาพแวดล้อม Production',
      lastCalculated: now.toISOString()
    };
  }
}
