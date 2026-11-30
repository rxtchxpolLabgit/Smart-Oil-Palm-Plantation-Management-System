/*
 * ==============================================================================
 * SMART PALM - ESP32 FIRMWARE SAMPLE SKETCH
 * Smart Oil Palm Plantation IoT Gateway Node (Zone A Station)
 * Microcontroller: ESP32-WROOM-32 / ESP32-S3
 * Compatible with SMART PALM Web Application REST API
 * ==============================================================================
 */

#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h> // ArduinoJson v6 or v7

// --- Wi-Fi Credentials ---
const char* ssid = "PALM_PLANTATION_WIFI";
const char* password = "FarmSecurePassword2026";

// --- Server REST API Endpoint ---
const char* serverApiUrl = "http://192.168.1.100:8080/api/sensors/data";
const char* deviceId = "ESP32-PALM-001";

// --- Hardware Pin Definitions ---
#define SOIL_MOISTURE_PIN   34  // ADC1_CH6 (Capacitive Soil Moisture v2.0)
#define SOIL_PH_PIN         35  // ADC1_CH7 (Analog Soil pH Probe)
#define RAIN_GAUGE_PIN      14  // Interrupt Pin for Tipping Bucket (0.2mm per tip)
#define DHT_PIN             4   // Temperature & Humidity Sensor (DHT22/SHT30)

// --- Calibration Constants ---
const int AIR_VALUE = 3200;      // ADC reading in completely dry air
const int WATER_VALUE = 1350;    // ADC reading submerged in water
const float PH_SLOPE = -5.70;    // pH sensor calibration slope
const float PH_OFFSET = 16.5;    // pH sensor zero offset

// --- Rain Gauge Variables ---
volatile unsigned int rainTipCount = 0;
const float MM_PER_TIP = 0.2; // 0.2 mm rain per bucket tip

void IRAM_ATTR countRainTip() {
  static unsigned long lastInterruptTime = 0;
  unsigned long interruptTime = millis();
  if (interruptTime - lastInterruptTime > 50) { // 50ms software debounce
    rainTipCount++;
    lastInterruptTime = interruptTime;
  }
}

// --- Setup ---
void setup() {
  Serial.begin(115200);
  delay(1000);
  Serial.println("\n[SMART PALM] ESP32 IoT Node Booting...");

  // Pin Configuration
  pinMode(SOIL_MOISTURE_PIN, INPUT);
  pinMode(SOIL_PH_PIN, INPUT);
  pinMode(RAIN_GAUGE_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(RAIN_GAUGE_PIN), countRainTip, FALLING);

  // Connect to WiFi
  connectWiFi();
}

// --- Connect WiFi Routine ---
void connectWiFi() {
  Serial.printf("[WiFi] Connecting to %s ", ssid);
  WiFi.mode(WIFI_STA);
  WiFi.begin(ssid, password);

  int retries = 0;
  while (WiFi.status() != WL_CONNECTED && retries < 20) {
    delay(500);
    Serial.print(".");
    retries++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    Serial.println("\n[WiFi] Connected successfully!");
    Serial.printf("[WiFi] IP Address: %s\n", WiFi.localIP().toString().c_str());
    Serial.printf("[WiFi] RSSI Signal: %d dBm\n", WiFi.RSSI());
  } else {
    Serial.println("\n[WiFi] Connection Failed! Will retry next loop.");
  }
}

// --- Sensor Reading Functions ---
float readSoilMoisture() {
  // Average multiple ADC samples to suppress analog noise
  long sum = 0;
  for (int i = 0; i < 20; i++) {
    sum += analogRead(SOIL_MOISTURE_PIN);
    delay(10);
  }
  float avgRaw = sum / 20.0;
  
  // Map raw ADC to 0.0 - 100.0% moisture
  float moisture = map(avgRaw, AIR_VALUE, WATER_VALUE, 0, 1000) / 10.0;
  return constrain(moisture, 0.0, 100.0);
}

float readSoilPh() {
  long sum = 0;
  for (int i = 0; i < 20; i++) {
    sum += analogRead(SOIL_PH_PIN);
    delay(10);
  }
  float voltage = (sum / 20.0) * (3.3 / 4095.0);
  float ph = (PH_SLOPE * voltage) + PH_OFFSET;
  return constrain(ph, 3.5, 9.0);
}

float readRainfall() {
  float rainfallMm = rainTipCount * MM_PER_TIP;
  // rainTipCount can be reset every hour or 24 hours depending on edge logic
  return rainfallMm;
}

// Simulated Temp & Humidity reader (or replace with DHT.readTemperature())
float readTemperature() {
  return 31.2 + (random(-10, 10) / 10.0);
}

float readHumidity() {
  return 68.5 + (random(-15, 15) / 10.0);
}

// --- Main Telemetry Transmission ---
void sendTelemetryData() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[HTTP] WiFi Disconnected, reconnecting...");
    connectWiFi();
    if (WiFi.status() != WL_CONNECTED) return;
  }

  // 1. Gather Sensor Values
  float soilMoisture = readSoilMoisture();
  float soilPh = readSoilPh();
  float rainfall = readRainfall();
  float temp = readTemperature();
  float hum = readHumidity();
  int rssi = WiFi.RSSI();

  // 2. Build JSON Payload
  StaticJsonDocument<384> doc;
  doc["device_id"] = deviceId;
  doc["soil_moisture"] = serialized(String(soilMoisture, 1));
  doc["soil_ph"] = serialized(String(soilPh, 2));
  doc["rainfall"] = serialized(String(rainfall, 1));
  doc["temperature"] = serialized(String(temp, 1));
  doc["humidity"] = serialized(String(hum, 1));
  doc["source"] = "live_esp32";
  doc["rssi"] = rssi;
  doc["battery_voltage"] = 4.12;

  String jsonString;
  serializeJson(doc, jsonString);

  Serial.println("[HTTP] Posting Telemetry: " + jsonString);

  // 3. Dispatch HTTP POST
  HTTPClient http;
  http.begin(serverApiUrl);
  http.addHeader("Content-Type", "application/json");

  int httpResponseCode = http.POST(jsonString);

  if (httpResponseCode > 0) {
    String response = http.getString();
    Serial.printf("[HTTP] Code: %d, Response: %s\n", httpResponseCode, response.c_str());
  } else {
    Serial.printf("[HTTP] Failed, Error: %s\n", http.errorToString(httpResponseCode).c_str());
  }

  http.end();
}

// --- Loop ---
void loop() {
  sendTelemetryData();
  
  // Transmit telemetry every 10 seconds (or 60 seconds in battery deployment)
  delay(10000);
}
