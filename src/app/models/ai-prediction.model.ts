export type ModelAlgorithm = 'linear_regression' | 'random_forest' | 'gradient_boosting';

export interface ModelMetrics {
  mae: number;   // Mean Absolute Error
  rmse: number;  // Root Mean Squared Error
  r2: number;    // R-Squared (0 - 1)
  latencyMs: number;
}

export interface PredictionHourlyStep {
  hourOffset: number; // +1h, +2h, ... +6h
  timeLabel: string;
  predictedMoisture: number; // %
  actualMoisture?: number; // for past comparison or current
  confidenceLower: number;
  confidenceUpper: number;
  weatherFactor: string; // e.g., "ฝนมีโอกาสตก 35%", "แดดจัดเร่งการระเหย"
}

export interface ModelComparisonData {
  algorithm: ModelAlgorithm;
  algorithmName: string;
  modelA_IoTOnly: ModelMetrics;
  modelB_IoTPlusWeather: ModelMetrics;
  featureImportance: { feature: string; importance: number }[];
}

export interface AIPredictionState {
  currentMoisture: number;
  currentPh: number;
  selectedAlgorithm: ModelAlgorithm;
  selectedDataSource: 'model_a_iot' | 'model_b_weather';
  forecast6Hours: PredictionHourlyStep[];
  overallTrend: 'decreasing' | 'increasing' | 'stable';
  trendRatePerHour: number; // e.g. -1.8% / hr
  expectedDryOutHour: number; // in how many hours until < 40%
  wateringAdvice: string;
  isSimulatedDemoNotice: string;
  lastCalculated: string;
}
