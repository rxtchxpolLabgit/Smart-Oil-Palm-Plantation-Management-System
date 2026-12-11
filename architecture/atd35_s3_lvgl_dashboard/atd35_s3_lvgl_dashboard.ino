/**
 * SMART PALM - Mini Dashboard (LVGL 8.x) for ArtronShop ATD3.5-S3
 * -----------------------------------------------------------------
 * Hardware : ArtronShop ATD3.5-S3 (ESP32-S3, 3.5" IPS 480x320, ST7796S + FT6336U)
 * Theme    : Clean White & Emerald Green (matching SMART PALM Web UI)
 *
 * Required Libraries (PlatformIO / Arduino IDE):
 *  1. ATD3.5-S3_Library  (https://github.com/ArtronShop/ATD3.5-S3_Library)
 *  2. lvgl (v8.3.x / v8.4.x)
 *  3. ArduinoJson (optional, when USE_WIFI_API == 1)
 */

#include <Arduino.h>
#include <ATD3.5-S3.h>
#include <lvgl.h>

// Set to 1 when you want to send/fetch data over Wi-Fi REST API
#define USE_WIFI_API 0

#if USE_WIFI_API
  #include <WiFi.h>
  #include <HTTPClient.h>
  const char* WIFI_SSID     = "YOUR_WIFI_SSID";
  const char* WIFI_PASSWORD = "YOUR_WIFI_PASSWORD";
  const char* API_ENDPOINT  = "http://your-server-ip:3000/api/sensors/data";
#endif

// ---- Palette (White & Emerald Theme) ----
#define COLOR_BG          lv_color_hex(0xF1F5F9)
#define COLOR_CARD        lv_color_hex(0xFFFFFF)
#define COLOR_BORDER      lv_color_hex(0xE2E8F0)
#define COLOR_TEXT_MAIN   lv_color_hex(0x0F172A)
#define COLOR_TEXT_MUTED  lv_color_hex(0x64748B)
#define COLOR_EMERALD     lv_color_hex(0x059669)
#define COLOR_EMERALD_BG  lv_color_hex(0xECFDF5)
#define COLOR_AMBER       lv_color_hex(0xD97706)
#define COLOR_AMBER_BG    lv_color_hex(0xFEF3C7)
#define COLOR_BLUE        lv_color_hex(0x0284C7)
#define COLOR_RED         lv_color_hex(0xDC2626)

// ---- Sensor State ----
struct SensorState {
  float soilMoisture = 48.4f;
  float soilPh       = 6.25f;
  float temperature  = 31.1f;
  float humidity     = 68.7f;
  float rainfall     = 0.0f;
  bool  rainSim      = false;
};

static SensorState state;
static unsigned long lastUpdateMs = 0;
static const unsigned long UPDATE_INTERVAL_MS = 3000;

// ---- LVGL UI Handles ----
static lv_obj_t* lblMoistureVal;
static lv_obj_t* barMoisture;
static lv_obj_t* lblMoistureStatus;
static lv_obj_t* lblPhVal;
static lv_obj_t* lblTempVal;
static lv_obj_t* lblHumVal;
static lv_obj_t* lblRainVal;
static lv_obj_t* lblAiAdvice;
static lv_obj_t* lblModeBadge;
static lv_obj_t* btnRain;
static lv_obj_t* lblBtnRain;

// ---- Helper: Create a styled white card ----
static lv_obj_t* create_card(lv_obj_t* parent, int x, int y, int w, int h) {
  lv_obj_t* card = lv_obj_create(parent);
  lv_obj_set_pos(card, x, y);
  lv_obj_set_size(card, w, h);
  lv_obj_clear_flag(card, LV_OBJ_FLAG_SCROLLABLE);
  lv_obj_set_style_bg_color(card, COLOR_CARD, 0);
  lv_obj_set_style_border_color(card, COLOR_BORDER, 0);
  lv_obj_set_style_border_width(card, 1, 0);
  lv_obj_set_style_radius(card, 12, 0);
  lv_obj_set_style_pad_all(card, 10, 0);
  return card;
}

static lv_obj_t* create_card_title(lv_obj_t* card, const char* title) {
  lv_obj_t* lbl = lv_label_create(card);
  lv_label_set_text(lbl, title);
  lv_obj_set_style_text_color(lbl, COLOR_TEXT_MUTED, 0);
  lv_obj_set_style_text_font(lbl, &lv_font_montserrat_12, 0);
  lv_obj_align(lbl, LV_ALIGN_TOP_LEFT, 0, 0);
  return lbl;
}

// ---- Update UI from SensorState ----
static void refresh_dashboard_ui() {
  char buf[32];

  // 1. Soil Moisture
  snprintf(buf, sizeof(buf), "%.1f %%", state.soilMoisture);
  lv_label_set_text(lblMoistureVal, buf);
  lv_bar_set_value(barMoisture, (int)constrain(state.soilMoisture, 0, 100), LV_ANIM_ON);

  if (state.soilMoisture < 40.0f) {
    lv_label_set_text(lblMoistureStatus, "Low - Water!");
    lv_obj_set_style_text_color(lblMoistureStatus, COLOR_RED, 0);
    lv_obj_set_style_bg_color(barMoisture, COLOR_RED, LV_PART_INDICATOR);
    lv_label_set_text(lblAiAdvice, "Water Needed\nSoon");
    lv_obj_set_style_text_color(lblAiAdvice, COLOR_AMBER, 0);
  } else if (state.soilMoisture > 75.0f) {
    lv_label_set_text(lblMoistureStatus, "High Moisture");
    lv_obj_set_style_text_color(lblMoistureStatus, COLOR_BLUE, 0);
    lv_obj_set_style_bg_color(barMoisture, COLOR_BLUE, LV_PART_INDICATOR);
    lv_label_set_text(lblAiAdvice, "Drainage\nCheck");
    lv_obj_set_style_text_color(lblAiAdvice, COLOR_BLUE, 0);
  } else {
    lv_label_set_text(lblMoistureStatus, "Normal (45-70)");
    lv_obj_set_style_text_color(lblMoistureStatus, COLOR_EMERALD, 0);
    lv_obj_set_style_bg_color(barMoisture, COLOR_EMERALD, LV_PART_INDICATOR);
    lv_label_set_text(lblAiAdvice, "Optimal\nCondition");
    lv_obj_set_style_text_color(lblAiAdvice, COLOR_EMERALD, 0);
  }

  // 2. Soil pH
  snprintf(buf, sizeof(buf), "%.2f pH", state.soilPh);
  lv_label_set_text(lblPhVal, buf);

  // 3. Temperature
  snprintf(buf, sizeof(buf), "%.1f C", state.temperature);
  lv_label_set_text(lblTempVal, buf);

  // 4. Humidity
  snprintf(buf, sizeof(buf), "%.1f %%", state.humidity);
  lv_label_set_text(lblHumVal, buf);

  // 5. Rainfall
  snprintf(buf, sizeof(buf), "%.1f mm", state.rainfall);
  lv_label_set_text(lblRainVal, buf);
}

// ---- Sensor Simulation Step (Replace with real sensor reads later) ----
static void simulate_sensors_step() {
  if (state.rainSim) {
    state.rainfall = constrain(state.rainfall + random(5, 20) * 0.1f, 0.0f, 35.0f);
    state.soilMoisture = constrain(state.soilMoisture + random(6, 15) * 0.1f, 25.0f, 88.0f);
    state.temperature = constrain(state.temperature - 0.2f, 24.0f, 36.0f);
    state.humidity = constrain(state.humidity + 1.2f, 50.0f, 95.0f);
  } else {
    state.rainfall = max(0.0f, state.rainfall - 0.4f);
    float deltaM = (random(-8, 6)) * 0.1f;
    state.soilMoisture = constrain(state.soilMoisture + deltaM, 25.0f, 82.0f);
    state.temperature = constrain(state.temperature + (random(-3, 4) * 0.1f), 26.0f, 38.0f);
    state.humidity = constrain(state.humidity + (random(-6, 7) * 0.1f), 48.0f, 90.0f);
  }
  state.soilPh = constrain(state.soilPh + (random(-2, 3) * 0.01f), 5.2f, 7.2f);
}

// ---- Touch Event Handlers ----
static void on_rain_btn_clicked(lv_event_t* e) {
  state.rainSim = !state.rainSim;
  if (state.rainSim) {
    lv_label_set_text(lblBtnRain, "Rain: ON");
    lv_obj_set_style_bg_color(btnRain, COLOR_BLUE, 0);
  } else {
    lv_label_set_text(lblBtnRain, "Sim Rain");
    lv_obj_set_style_bg_color(btnRain, COLOR_EMERALD, 0);
  }
  simulate_sensors_step();
  refresh_dashboard_ui();
}

static void on_refresh_btn_clicked(lv_event_t* e) {
  simulate_sensors_step();
  refresh_dashboard_ui();
}

// ---- Build 480x320 Mini Dashboard UI ----
static void build_smart_palm_ui() {
  lv_obj_t* scr = lv_scr_act();
  lv_obj_set_style_bg_color(scr, COLOR_BG, 0);
  lv_obj_clear_flag(scr, LV_OBJ_FLAG_SCROLLABLE);

  // 1. Top Header Bar (480 x 42)
  lv_obj_t* header = lv_obj_create(scr);
  lv_obj_set_pos(header, 8, 8);
  lv_obj_set_size(header, 464, 40);
  lv_obj_clear_flag(header, LV_OBJ_FLAG_SCROLLABLE);
  lv_obj_set_style_bg_color(header, COLOR_CARD, 0);
  lv_obj_set_style_border_color(header, COLOR_BORDER, 0);
  lv_obj_set_style_border_width(header, 1, 0);
  lv_obj_set_style_radius(header, 10, 0);
  lv_obj_set_style_pad_hor(header, 12, 0);

  lv_obj_t* lblBrand = lv_label_create(header);
  lv_label_set_text(lblBrand, "SMART PALM  |  Field Monitor");
  lv_obj_set_style_text_color(lblBrand, COLOR_EMERALD, 0);
  lv_obj_set_style_text_font(lblBrand, &lv_font_montserrat_14, 0);
  lv_obj_align(lblBrand, LV_ALIGN_LEFT_MID, 0, 0);

  lblModeBadge = lv_label_create(header);
  lv_label_set_text(lblModeBadge, "SIMULATION");
  lv_obj_set_style_text_color(lblModeBadge, COLOR_AMBER, 0);
  lv_obj_set_style_bg_color(lblModeBadge, COLOR_AMBER_BG, 0);
  lv_obj_set_style_bg_opa(lblModeBadge, LV_OPA_COVER, 0);
  lv_obj_set_style_pad_hor(lblModeBadge, 8, 0);
  lv_obj_set_style_pad_ver(lblModeBadge, 3, 0);
  lv_obj_set_style_radius(lblModeBadge, 8, 0);
  lv_obj_set_style_text_font(lblModeBadge, &lv_font_montserrat_12, 0);
  lv_obj_align(lblModeBadge, LV_ALIGN_RIGHT_MID, 0, 0);

  // 2. Grid Row 1 (y = 56, height = 98, 3 cards x 149px)
  // Card 1: Soil Moisture
  lv_obj_t* c1 = create_card(scr, 8, 56, 150, 98);
  create_card_title(c1, "Soil Moisture");
  lblMoistureVal = lv_label_create(c1);
  lv_obj_set_style_text_color(lblMoistureVal, COLOR_EMERALD, 0);
  lv_obj_set_style_text_font(lblMoistureVal, &lv_font_montserrat_22, 0);
  lv_obj_align(lblMoistureVal, LV_ALIGN_LEFT_MID, 0, -4);

  barMoisture = lv_bar_create(c1);
  lv_obj_set_size(barMoisture, 128, 8);
  lv_bar_set_range(barMoisture, 0, 100);
  lv_obj_align(barMoisture, LV_ALIGN_BOTTOM_LEFT, 0, -16);
  lv_obj_set_style_bg_color(barMoisture, COLOR_EMERALD_BG, LV_PART_MAIN);
  lv_obj_set_style_bg_color(barMoisture, COLOR_EMERALD, LV_PART_INDICATOR);

  lblMoistureStatus = lv_label_create(c1);
  lv_obj_set_style_text_font(lblMoistureStatus, &lv_font_montserrat_12, 0);
  lv_obj_align(lblMoistureStatus, LV_ALIGN_BOTTOM_LEFT, 0, 0);

  // Card 2: Soil pH
  lv_obj_t* c2 = create_card(scr, 165, 56, 150, 98);
  create_card_title(c2, "Soil pH");
  lblPhVal = lv_label_create(c2);
  lv_obj_set_style_text_color(lblPhVal, COLOR_AMBER, 0);
  lv_obj_set_style_text_font(lblPhVal, &lv_font_montserrat_22, 0);
  lv_obj_align(lblPhVal, LV_ALIGN_LEFT_MID, 0, -2);
  lv_obj_t* lblPhSub = lv_label_create(c2);
  lv_label_set_text(lblPhSub, "Target: 5.5 - 6.5");
  lv_obj_set_style_text_color(lblPhSub, COLOR_TEXT_MUTED, 0);
  lv_obj_set_style_text_font(lblPhSub, &lv_font_montserrat_12, 0);
  lv_obj_align(lblPhSub, LV_ALIGN_BOTTOM_LEFT, 0, 0);

  // Card 3: Temperature
  lv_obj_t* c3 = create_card(scr, 322, 56, 150, 98);
  create_card_title(c3, "Air Temp");
  lblTempVal = lv_label_create(c3);
  lv_obj_set_style_text_color(lblTempVal, COLOR_TEXT_MAIN, 0);
  lv_obj_set_style_text_font(lblTempVal, &lv_font_montserrat_22, 0);
  lv_obj_align(lblTempVal, LV_ALIGN_LEFT_MID, 0, -2);
  lv_obj_t* lblTempSub = lv_label_create(c3);
  lv_label_set_text(lblTempSub, "Plot A - Palm");
  lv_obj_set_style_text_color(lblTempSub, COLOR_TEXT_MUTED, 0);
  lv_obj_set_style_text_font(lblTempSub, &lv_font_montserrat_12, 0);
  lv_obj_align(lblTempSub, LV_ALIGN_BOTTOM_LEFT, 0, 0);

  // 3. Grid Row 2 (y = 162, height = 98, 3 cards x 150px)
  // Card 4: Humidity
  lv_obj_t* c4 = create_card(scr, 8, 162, 150, 98);
  create_card_title(c4, "Humidity");
  lblHumVal = lv_label_create(c4);
  lv_obj_set_style_text_color(lblHumVal, COLOR_BLUE, 0);
  lv_obj_set_style_text_font(lblHumVal, &lv_font_montserrat_22, 0);
  lv_obj_align(lblHumVal, LV_ALIGN_LEFT_MID, 0, -2);
  lv_obj_t* lblHumSub = lv_label_create(c4);
  lv_label_set_text(lblHumSub, "Relative RH");
  lv_obj_set_style_text_color(lblHumSub, COLOR_TEXT_MUTED, 0);
  lv_obj_set_style_text_font(lblHumSub, &lv_font_montserrat_12, 0);
  lv_obj_align(lblHumSub, LV_ALIGN_BOTTOM_LEFT, 0, 0);

  // Card 5: Rainfall
  lv_obj_t* c5 = create_card(scr, 165, 162, 150, 98);
  create_card_title(c5, "Rainfall");
  lblRainVal = lv_label_create(c5);
  lv_obj_set_style_text_color(lblRainVal, COLOR_TEXT_MAIN, 0);
  lv_obj_set_style_text_font(lblRainVal, &lv_font_montserrat_22, 0);
  lv_obj_align(lblRainVal, LV_ALIGN_LEFT_MID, 0, -2);
  lv_obj_t* lblRainSub = lv_label_create(c5);
  lv_label_set_text(lblRainSub, "Rain Gauge (mm)");
  lv_obj_set_style_text_color(lblRainSub, COLOR_TEXT_MUTED, 0);
  lv_obj_set_style_text_font(lblRainSub, &lv_font_montserrat_12, 0);
  lv_obj_align(lblRainSub, LV_ALIGN_BOTTOM_LEFT, 0, 0);

  // Card 6: AI Status
  lv_obj_t* c6 = create_card(scr, 322, 162, 150, 98);
  create_card_title(c6, "AI Insight");
  lblAiAdvice = lv_label_create(c6);
  lv_obj_set_style_text_font(lblAiAdvice, &lv_font_montserrat_16, 0);
  lv_obj_align(lblAiAdvice, LV_ALIGN_LEFT_MID, 0, 6);

  // 4. Bottom Action Bar (y = 268, height = 44)
  lv_obj_t* footer = lv_obj_create(scr);
  lv_obj_set_pos(footer, 8, 268);
  lv_obj_set_size(footer, 464, 44);
  lv_obj_clear_flag(footer, LV_OBJ_FLAG_SCROLLABLE);
  lv_obj_set_style_bg_color(footer, COLOR_CARD, 0);
  lv_obj_set_style_border_color(footer, COLOR_BORDER, 0);
  lv_obj_set_style_border_width(footer, 1, 0);
  lv_obj_set_style_radius(footer, 10, 0);
  lv_obj_set_style_pad_hor(footer, 10, 0);

  lv_obj_t* lblDevice = lv_label_create(footer);
  lv_label_set_text(lblDevice, "ID: ESP32-PALM-001");
  lv_obj_set_style_text_color(lblDevice, COLOR_TEXT_MUTED, 0);
  lv_obj_set_style_text_font(lblDevice, &lv_font_montserrat_12, 0);
  lv_obj_align(lblDevice, LV_ALIGN_LEFT_MID, 0, 0);

  // Button: Sim Rain
  btnRain = lv_btn_create(footer);
  lv_obj_set_size(btnRain, 95, 30);
  lv_obj_align(btnRain, LV_ALIGN_RIGHT_MID, -104, 0);
  lv_obj_set_style_bg_color(btnRain, COLOR_EMERALD, 0);
  lv_obj_set_style_radius(btnRain, 8, 0);
  lv_obj_add_event_cb(btnRain, on_rain_btn_clicked, LV_EVENT_CLICKED, NULL);
  lblBtnRain = lv_label_create(btnRain);
  lv_label_set_text(lblBtnRain, "Sim Rain");
  lv_obj_center(lblBtnRain);

  // Button: Refresh
  lv_obj_t* btnRefresh = lv_btn_create(footer);
  lv_obj_set_size(btnRefresh, 95, 30);
  lv_obj_align(btnRefresh, LV_ALIGN_RIGHT_MID, 0, 0);
  lv_obj_set_style_bg_color(btnRefresh, COLOR_TEXT_MAIN, 0);
  lv_obj_set_style_radius(btnRefresh, 8, 0);
  lv_obj_add_event_cb(btnRefresh, on_refresh_btn_clicked, LV_EVENT_CLICKED, NULL);
  lv_obj_t* lblBtnRef = lv_label_create(btnRefresh);
  lv_label_set_text(lblBtnRef, "Refresh");
  lv_obj_center(lblBtnRef);
}

void setup() {
  Serial.begin(115200);

  // Initialize ATD3.5-S3 Display & Touch with LVGL
  Display.begin();
  Touch.begin();
  Display.useLVGL();
  Touch.useLVGL();

#if USE_WIFI_API
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  Serial.print("Connecting WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(300);
    Serial.print(".");
  }
  Serial.println("\nWiFi Connected!");
#endif

  build_smart_palm_ui();
  refresh_dashboard_ui();
}

void loop() {
  lv_timer_handler();
  Display.loop();

  if (millis() - lastUpdateMs >= UPDATE_INTERVAL_MS) {
    lastUpdateMs = millis();
    simulate_sensors_step();
    refresh_dashboard_ui();
  }

  delay(5);
}
