import { Injectable, signal } from '@angular/core';

export interface IoTDeviceEntity {
  deviceId: string;
  deviceName: string;
  farmPlotId: string;
  farmPlotName: string;
  firmwareVersion: string;
  hardwareModel: string;
  macAddress: string;
  ipAddress: string;
  sensorsAttached: string[];
  connectionChannel: 'WiFi 2.4GHz' | '4G LTE-M / NB-IoT' | 'LoRaWAN';
  status: 'online' | 'offline' | 'simulation_mock';
  lastPing: string;
  batteryPercent: number;
  rssiSignal: number;
  apiEndpoint: string;
  mqttTopic: string;
}

export interface MqttBrokerConfig {
  brokerUrl: string;
  port: number;
  clientId: string;
  topicPrefix: string;
  username: string;
  connected: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class IoTIntegrationService {
  public readonly registeredDevices = signal<IoTDeviceEntity[]>([
    {
      deviceId: 'ESP32-PALM-001',
      deviceName: 'โหนดแปลงสุวรรณปาล์ม (Zone A Gateway)',
      farmPlotId: 'plot-001',
      farmPlotName: 'แปลงสุวรรณปาล์ม (โซน A)',
      firmwareVersion: 'v2.4.1-palm-release',
      hardwareModel: 'ESP32-WROOM-32D Custom PCB',
      macAddress: '24:0A:C4:8B:11:FE',
      ipAddress: '192.168.1.145 (Static / Local DHCP)',
      sensorsAttached: ['Capacitive Soil Moisture v2.0', 'Industrial Soil pH Probe (Modbus RS485)', 'Tipping Bucket Rain Gauge', 'SHT30 Temp & Humidity'],
      connectionChannel: 'WiFi 2.4GHz',
      status: 'simulation_mock',
      lastPing: new Date().toISOString(),
      batteryPercent: 94,
      rssiSignal: -65,
      apiEndpoint: '/api/sensors/data',
      mqttTopic: 'smartpalm/plot01/telemetry'
    },
    {
      deviceId: 'ESP32-PALM-002',
      deviceName: 'โหนดแปลงวังวิเศษ (Zone B Station)',
      farmPlotId: 'plot-002',
      farmPlotName: 'แปลงวังวิเศษ (โซน B)',
      firmwareVersion: 'v2.4.1-palm-release',
      hardwareModel: 'ESP32-S3 WROVER Solar Edge',
      macAddress: '30:AE:A4:07:9C:2A',
      ipAddress: '10.0.4.88 (NB-IoT Modem)',
      sensorsAttached: ['Capacitive Soil Moisture', 'Rain Gauge', 'DHT22 / AM2302'],
      connectionChannel: '4G LTE-M / NB-IoT',
      status: 'simulation_mock',
      lastPing: new Date(Date.now() - 1000 * 60 * 3).toISOString(),
      batteryPercent: 88,
      rssiSignal: -71,
      apiEndpoint: '/api/sensors/data',
      mqttTopic: 'smartpalm/plot02/telemetry'
    }
  ]);

  public readonly mqttConfig = signal<MqttBrokerConfig>({
    brokerUrl: 'mqtt.smartpalm-iot.cloud',
    port: 8883,
    clientId: 'smartpalm-web-dashboard-01',
    topicPrefix: 'smartpalm/telemetry/+',
    username: 'palm_gateway_client',
    connected: false // disconnected in simulation mode
  });

  // REST API Endpoints Specification Data
  public readonly restApiEndpoints = [
    {
      method: 'GET',
      path: '/api/sensors/latest',
      description: 'ดึงค่าเทเลเมตรีล่าสุดของเซนเซอร์ทุกตัว (ความชื้น, pH, ฝน, อุณหภูมิ, ความชื้นสัมพัทธ์)'
    },
    {
      method: 'GET',
      path: '/api/sensors/history?range=24h',
      description: 'ดึงข้อมูลย้อนหลัง 24 ชม. ของเซนเซอร์เพื่อแสดงกราฟ Time-Series'
    },
    {
      method: 'POST',
      path: '/api/sensors/data',
      description: 'Endpoint สำหรับบอร์ด ESP32 ส่งข้อมูล Telemetry Payload ผ่าน HTTP POST JSON'
    },
    {
      method: 'GET',
      path: '/api/devices',
      description: 'ดึงรายการอุปกรณ์ IoT, สถานะ Online/Offline, แบตเตอรี่, RSSI'
    },
    {
      method: 'GET',
      path: '/api/ai/prediction',
      description: 'ดึงผลการพยากรณ์ความชื้นในดิน 6 ชั่วโมงล่วงหน้าจากโมเดล AI Regression'
    },
    {
      method: 'GET',
      path: '/api/weather',
      description: 'ดึงข้อมูลสภาพอากาศและพยากรณ์ฝนในพื้นที่สวนปาล์ม'
    }
  ];

  public readonly sampleEsp32Payload = {
    device_id: 'ESP32-PALM-001',
    soil_moisture: 42.5,
    soil_ph: 6.2,
    rainfall: 0.0,
    temperature: 31.2,
    humidity: 72.5,
    battery_voltage: 4.12,
    rssi: -65,
    source: 'simulation',
    timestamp: '2026-11-30T18:00:00.000Z'
  };
}
