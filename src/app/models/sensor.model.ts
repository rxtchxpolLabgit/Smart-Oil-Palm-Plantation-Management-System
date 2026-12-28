export type SensorType = 
  | 'soil_moisture' 
  | 'soil_ph' 
  | 'rainfall' 
  | 'temperature' 
  | 'humidity'
  | 'soil_n'
  | 'soil_p'
  | 'soil_k';

export type SensorStatus = 'normal' | 'warning' | 'critical' | 'offline';

export interface SensorItem {
  id: string;
  name: string;
  nameTh: string;
  type: SensorType;
  value: number;
  unit: string;
  status: SensorStatus;
  lastUpdated: string; // ISO string
  minThreshold: number;
  maxThreshold: number;
  batteryLevel: number; // 0 - 100%
  signalRssi: number; // dBm e.g. -68
  online: boolean;
  icon: string;
  description: string;
  trend: 'up' | 'down' | 'stable';
  change24h: number;
}

export interface SensorReadingHistory {
  timestamp: string;
  timeLabel: string;
  soilMoisture: number;
  soilPh: number;
  rainfall: number;
  temperature: number;
  humidity: number;
}

export interface IoTTelemetryPayload {
  device_id: string;
  soil_moisture: number;
  soil_ph: number;
  rainfall: number;
  temperature: number;
  humidity: number;
  source: 'simulation' | 'live_esp32';
  timestamp: string;
}

export interface SimulationConfig {
  isRunning: boolean;
  intervalSeconds: number;
  mode: 'simulation' | 'live_iot'; // live_iot placeholder
  rainSimulationActive: boolean;
  droughtSimulationActive: boolean;
  manualOverride: boolean;
  overrideValues: {
    soilMoisture?: number;
    soilPh?: number;
    rainfall?: number;
    temperature?: number;
    humidity?: number;
    soilN?: number;
    soilP?: number;
    soilK?: number;
  };
}
