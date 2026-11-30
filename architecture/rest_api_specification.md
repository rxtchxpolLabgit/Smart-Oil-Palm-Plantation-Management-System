# SMART PALM - REST API SPECIFICATION
**Version:** 1.0.0 (Production Blueprint)  
**Base URL:** `http://api.smartpalm.example.com` or `http://localhost:8080`  
**Content-Type:** `application/json; charset=utf-8`

---

## 1. IoT Telemetry Ingestion (ESP32 Gateway)

### `POST /api/sensors/data`
รับข้อมูลการตรวจวัดจากบอร์ดไมโครคอนโทรลเลอร์ ESP32 ประจำแปลงปลูก

#### Request Headers
| Header | Value | Description |
|---|---|---|
| `Content-Type` | `application/json` | ฟอร์แมต JSON Payload |
| `X-API-KEY` | `palm_sec_token_xxxxxxxx` | คีย์ยืนยันความปลอดภัยของโหนดฮาร์ดแวร์ |

#### Request Body Schema
```json
{
  "device_id": "ESP32-PALM-001",
  "soil_moisture": 42.5,
  "soil_ph": 6.20,
  "rainfall": 0.0,
  "temperature": 31.2,
  "humidity": 72.5,
  "battery_voltage": 4.12,
  "rssi": -65,
  "source": "live_esp32",
  "timestamp": "2026-11-30T18:00:00.000Z"
}
```

#### Response (201 Created)
```json
{
  "status": "success",
  "message": "Telemetry reading ingested successfully",
  "data": {
    "log_id": 10482,
    "device_id": "ESP32-PALM-001",
    "alerts_triggered": []
  }
}
```

---

## 2. Sensor Telemetry Retrieval

### `GET /api/sensors/latest`
ดึงข้อมูลเซนเซอร์ล่าสุดของทุกตัวเพื่อนำไปแสดงผลบน Dashboard

#### Query Parameters
- `plot_id` (optional): รหัสแปลง เช่น `plot-001`

#### Response (200 OK)
```json
{
  "status": "success",
  "timestamp": "2026-11-30T18:45:00.000Z",
  "source": "simulation",
  "data": [
    {
      "id": "sensor-soil-moisture-01",
      "name": "Soil Moisture Sensor",
      "value": 48.5,
      "unit": "%",
      "status": "normal",
      "battery": 94,
      "signal_rssi": -65,
      "last_updated": "2026-11-30T18:44:58.000Z"
    },
    {
      "id": "sensor-soil-ph-01",
      "name": "Soil pH Sensor",
      "value": 6.20,
      "unit": "pH",
      "status": "normal",
      "battery": 88,
      "signal_rssi": -71,
      "last_updated": "2026-11-30T18:44:58.000Z"
    }
  ]
}
```

---

### `GET /api/sensors/history`
ดึงข้อมูลย้อนหลังสำหรับวาดกราฟเส้น Time-Series

#### Query Parameters
- `range` (string, optional, default: `24h`): `24h`, `7d`, `30d`
- `sensor_type` (string, optional): `soil_moisture`, `soil_ph`, `rainfall`, `temperature`, `humidity`

#### Response (200 OK)
```json
{
  "status": "success",
  "count": 24,
  "range": "24h",
  "data": [
    {
      "time_label": "12:00",
      "soil_moisture": 49.2,
      "soil_ph": 6.18,
      "rainfall": 0.0,
      "temperature": 32.5,
      "humidity": 64.0
    }
  ]
}
```

---

## 3. AI Predictive Model

### `GET /api/ai/prediction`
ดึงผลการวิเคราะห์พยากรณ์ความชื้นล่วงหน้า 6 ชั่วโมง

#### Query Parameters
- `algorithm` (optional): `gradient_boosting` (default), `random_forest`, `linear_regression`
- `mode` (optional): `model_b_weather` (default) หรือ `model_a_iot`

#### Response (200 OK)
```json
{
  "status": "success",
  "algorithm": "gradient_boosting",
  "data_source": "model_b_weather",
  "current_moisture": 48.5,
  "trend_rate_per_hour": -1.25,
  "expected_dry_out_hour": 5,
  "forecast_6h": [
    {
      "hour_offset": 1,
      "time_label": "19:00",
      "predicted_moisture": 47.3,
      "ci_95_lower": 45.8,
      "ci_95_upper": 48.8,
      "weather_factor": "สภาวะค่ำคืนอัตราการคายน้ำเริ่มลดลง"
    }
  ],
  "metrics": {
    "mae": 0.94,
    "rmse": 1.28,
    "r2": 0.971
  },
  "watering_advisory": "ความชื้นในดินอยู่ในเกณฑ์สมดุล ยังไม่ต้องเปิดระบบน้ำ"
}
```

---

## 4. Farm Plots & Management

- `GET /api/farms/plots` - รายการแปลงปลูกทั้งหมด
- `POST /api/farms/plots` - เพิ่มแปลงใหม่
- `PUT /api/farms/plots/:id` - แก้ไขข้อมูลแปลง
- `DELETE /api/farms/plots/:id` - ลบแปลง
- `GET /api/production/harvests` - ประวัติการเก็บเกี่ยวผลผลิต
- `POST /api/production/harvests` - บันทึกการเก็บเกี่ยวผลผลิตใหม่
- `GET /api/finance/transactions` - ประวัติรายรับและรายจ่าย
- `POST /api/finance/transactions` - บันทึกธุรกรรมทางการเงินใหม่
- `GET /api/activities` - รายการกิจกรรมงานสวน
- `POST /api/activities` - เพิ่มกิจกรรมใหม่
