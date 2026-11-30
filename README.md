# SMART PALM 🌴
### Smart Oil Palm Plantation Management System
**ระบบบริหารจัดการสวนปาล์มน้ำมันอัจฉริยะด้วย AI และ IoT**

🌐 **Live Demo (เปิดใช้งานผ่านเว็บได้เลย):** https://rxtchxpolLabgit.github.io/Smart-Oil-Palm-Plantation-Management-System/

---

![SMART PALM](https://img.shields.io/badge/Angular-21.2-10b981?style=for-the-badge&logo=angular)
![Chart.js](https://img.shields.io/badge/Chart.js-4.x-00ff87?style=for-the-badge&logo=chartdotjs)
![IoT Ready](https://img.shields.io/badge/Hardware-ESP32%20Ready-fbbf24?style=for-the-badge&logo=espressif)
![Database](https://img.shields.io/badge/Database-MySQL%20Schema%20Ready-38bdf8?style=for-the-badge&logo=mysql)

## 1. บทนำ (Project Overview)
**SMART PALM** คือเว็บแอปพลิเคชันระดับองค์กร (Modern Enterprise SaaS) สำหรับบริหารจัดการสวนปาล์มน้ำมันอย่างแม่นยำ (Precision Agriculture) โดยในเวอร์ชัน Prototype นี้ ระบบมี **Software Simulation Engine ในตัว** สำหรับจำลองสัญญาณข้อมูลจากเซนเซอร์ IoT แบบเรียลไทม์ และจำลองแบบจำลองคณิตศาสตร์ปัญญาประดิษฐ์ (AI Predictive Analytics) เพื่อให้สามารถเปิดใช้งานและทดสอบฟังก์ชันงานสวนได้ครบทุกมิติ โดยไม่ต้องรอการติดตั้งฮาร์ดแวร์จริง

สถาปัตยกรรมทั้งระบบถูกแยกอิสระ (Separation of Concerns) ทำให้สามารถนำบอร์ด **ESP32** และเซนเซอร์จริงมาเสียบต่อผ่าน **HTTP REST API** หรือ **MQTT** ได้ทันทีในอนาคต โดยไม่ต้องรื้อโค้ด Frontend ใหม่

---

## 2. จุดเด่นและระบบการทำงาน 10 โมดูล (Core Modules)

| โมดูล | ฟังก์ชันการทำงานหลัก |
|---|---|
| **1. Dashboard** | ภาพรวมสวนปาล์ม, สถิติพื้นที่-จำนวนต้น, สถานะเซนเซอร์ 5 ตัว, กราฟ 4 ชุด (ความชื้น 24 ชม., อุณหภูมิ-ความชื้นสัมพัทธ์, ปริมาณฝน, แนวโน้ม AI 6 ชม.), AI Insight และ Weather Brief |
| **2. IoT Monitoring** | ตรวจสอบเซนเซอร์ 5 ชนิด (ความชื้นในดิน %, pH, ปริมาณน้ำฝน mm, อุณหภูมิ °C, ความชื้นอากาศ %), แบตเตอรี่, RSSI, สถานะ Online, ป้าย SIMULATED DATA, ปุ่ม Start/Stop/Reset, และหน้าต่าง Sensor Detail เมื่อคลิก |
| **3. AI Prediction** | พยากรณ์ความชื้นในดินล่วงหน้า 6 ชั่วโมง, กราฟ Actual vs Predicted พร้อมแถบความเชื่อมั่น 95% CI, สลับเปรียบเทียบโมเดล Linear Regression, Random Forest, Gradient Boosting และวัดผลด้วย MAE, RMSE, R² (เปรียบเทียบ Model A: IoT Only vs Model B: IoT + Weather API) |
| **4. Weather Monitoring** | รายงานสภาพอากาศ อ.กาญจนดิษฐ์ จ.สุราษฎร์ธานี, อุณหภูมิ, ความชื้น, ปริมาณฝน, โอกาสเกิดฝน (PoP), พยากรณ์รายชั่วโมง 12 ชม. ล่วงหน้า และกราฟแนวโน้มสภาพอากาศ (Demo Weather Data Banner) |
| **5. Water & Fertilizer** | **ระบบน้ำ:** วิเคราะห์ความชื้น แนะนำช่วงเวลาให้น้ำ บันทึกประวัติการให้น้ำ Add/Edit/Delete <br>**ระบบปุ๋ย:** บันทึกวันที่ ชนิดปุ๋ย วิธีใส่ วิเคราะห์ความพร้อมของสภาพดิน (pH และฝน) เพื่อแนะนำจังหวะเวลาที่ควรใส่ปุ๋ย (ไม่มีการแนะนำสูตร/ปริมาณตามเงื่อนไข) |
| **6. Farm Management** | จัดการแปลงปลูก (Add/Edit/Delete), บันทึกชื่อแปลง, ขนาดพื้นที่ (ไร่), จำนวนต้นปาล์ม, อายุปาล์ม (ปี), สายพันธุ์, คุณสมบัติดิน และหน้าต่าง Farm Detail |
| **7. Production Management** | จัดการผลผลิตทะลายปาล์มสด, วันที่เก็บเกี่ยว, น้ำหนัก (กก.), ราคาต่อ กก., คำนวณยอดเงินรวมอัตโนมัติ, ตารางประวัติการเก็บเกี่ยว, และกราฟสถิติผลผลิตรายเดือน |
| **8. Finance Management** | บันทึกรายรับ (ขายปาล์ม/อื่น ๆ) และรายจ่าย (ปุ๋ย, น้ำมัน, ค่าแรง, อุปกรณ์), สรุปกำไรสุทธิ (Net Profit), Profit Margin %, กราฟการเงินรายเดือน และสัดส่วนค่าใช้จ่าย |
| **9. Activity & Notification** | วางแผนกิจกรรมงานสวน (ให้น้ำ, ใส่ปุ๋ย, ตัดหญ้า, ตรวจเซนเซอร์, เก็บเกี่ยว), บันทึกสถานะและกำหนดการ, ระบบแจ้งเตือนวิกฤต (ความชื้นต่ำ, ดินกรดจัด, แนวโน้มฝนตกหนัก, งานค้าง) พร้อมแถบแจ้งเตือน Toast |
| **10. Settings & Simulation** | **Simulation Settings:** ปรับความเร็วลูปสุ่ม (1s, 3s, 5s), สไลเดอร์ปรับค่าเซนเซอร์ด้วยตนเอง, สั่งจำลองพายุฝนตกชุก, สั่งจำลองแดดร้อนแล้งจัด, รีเซ็ตค่า <br>**IoT Device Settings:** ทะเบียนอุปกรณ์ ESP32, MAC, IP, MQTT Topic, ตรวจสอบความพร้อมการเชื่อมต่อฮาร์ดแวร์จริง |

---

## 3. Design System & User Interface

- **ธีมหลัก:** Dark Emerald Green (`#061a14`), Forest Green (`#0c261e`), Neon Cyber Green (`#00ff87`), Gold Accent (`#fbbf24`), Crisp White (`#f8fafc`)
- **รูปแบบ:** Modern SaaS Agriculture Dashboard, Glassmorphism, Micro-interactions, Glow Badges, Responsive รองรับหน้าจอ Desktop, Tablet และ Mobile
- **ไอคอนและฟอนต์:** Google Fonts (`Prompt` สำหรับภาษาไทย, `Inter` สำหรับภาษาอังกฤษ) และ `Material Symbols Rounded`

---

## 4. โครงสร้างซอร์สโค้ด (Project Directory Structure)

```
smart-palm/
├── architecture/
│   ├── mysql_schema.sql             # สคริปต์ฐานข้อมูล MySQL (9 ตารางพร้อมความสัมพันธ์)
│   ├── esp32_firmware_sample.ino    # ซอร์สโค้ด ESP32 Firmware C++ เชื่อมต่อ WiFi & POST Telemetry
│   └── rest_api_specification.md    # รายละเอียด REST API OpenAPI Specification
├── src/
│   ├── app/
│   │   ├── components/
│   │   │   ├── layout/              # Sidebar, Topbar, Toast Container
│   │   │   ├── dashboard/           # Module 1: ภาพรวมสวนและกราฟ 4 ชุด
│   │   │   ├── iot-monitoring/      # Module 2: เซนเซอร์ 5 ชนิด & Time-Series
│   │   │   ├── ai-prediction/       # Module 3: AI พยากรณ์ 6 ชม. & เปรียบเทียบ ML
│   │   │   ├── weather/             # Module 4: สภาพอากาศรายชั่วโมง & พยากรณ์ฝน
│   │   │   ├── water-fertilizer/    # Module 5: จัดการระบบน้ำและปุ๋ย
│   │   │   ├── farm-management/     # Module 6: จัดการแปลงปลูกปาล์ม
│   │   │   ├── production/          # Module 7: ผลผลิต & กราฟทะลายปาล์ม
│   │   │   ├── finance/             # Module 8: รายรับ-รายจ่าย & กำไรสุทธิ
│   │   │   ├── activity/            # Module 9: กิจกรรมสวน & ศูนย์แจ้งเตือน
│   │   │   └── settings/            # Module 10: ตั้งค่าการจำลอง & โหนด IoT
│   │   ├── models/                  # TypeScript Interfaces & Types
│   │   ├── services/                # Reactive Services (RxJS / Signals & LocalStorage)
│   │   ├── app.routes.ts            # Angular 21 Standalone Lazy Routes
│   │   ├── app.ts / app.html        # App Shell Layout
│   │   └── app.config.ts            # Application Config
│   ├── styles.scss                  # Design System SCSS Theme
│   └── index.html                   # Entry HTML with Fonts & Icons
├── angular.json
├── package.json
└── README.md
```

---

## 5. วิธีการติดตั้งและเปิดใช้งาน (Installation & Running)

### ข้อกำหนดเบื้องต้น
- **Node.js:** v18.0.0 หรือใหม่กว่า (แนะนำ Node.js v20 หรือ v24)
- **NPM:** v9.0.0 หรือใหม่กว่า

### ขั้นตอนการรันโปรเจกต์
1. เปิด Terminal / PowerShell แล้วเข้าไปที่โฟลเดอร์โปรเจกต์:
   ```bash
   cd "C:\Users\ratch\.gemini\antigravity\scratch\smart-palm"
   ```

2. ติดตั้ง Dependencies (หากยังไม่ได้ติดตั้ง):
   ```bash
   npm install
   ```

3. สตาร์ท Development Server:
   ```bash
   npm start
   # หรือ
   npx ng serve --open
   ```

4. เปิดเบราว์เซอร์ไปที่:
   ```
   http://localhost:4200
   ```

---

## 6. การเชื่อมต่อฮาร์ดแวร์ ESP32 ในอนาคต (Future IoT Integration)

ระบบถูกออกแบบให้สลับจาก **Simulation Mode** สู่ **Live IoT Mode** ได้อย่างง่ายดาย:
1. เปิดไฟล์ `architecture/esp32_firmware_sample.ino`
2. กำหนดค่า `ssid`, `password` ของ Wi-Fi และ `serverApiUrl` ของเซิร์ฟเวอร์
3. บอร์ด ESP32 จะอ่านค่าจากโพรบวัดความชื้น (ADC Pin 34), โพรบ pH (Pin 35), Rain Gauge (Pin 14) และอุณหภูมิ/ความชื้น แล้วส่งข้อมูลผ่าน `POST /api/sensors/data`
4. Backend จะบันทึกลงฐานข้อมูล MySQL (ตามสคริปต์ `architecture/mysql_schema.sql`)
5. Frontend สามารถสลับ Data Source ใน `IoTIntegrationService` เพื่อรับสตรีมข้อมูลจริงได้ทันที
