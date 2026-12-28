# SMART PALM AI — Database & Security Architecture Design
**ระบบฐานข้อมูลและความปลอดภัยสำหรับระบบวิเคราะห์และประเมินความเสี่ยงสวนปาล์มน้ำมันอัจฉริยะ**

---

## 1. ภาพรวมการออกแบบฐานข้อมูล (Hybrid Cloud & Relational Design)

ระบบออกแบบให้รองรับทั้ง **Amazon DynamoDB** (สำหรับระบบคลาวด์ AWS Serverless) และ **MySQL 8.0** (สำหรับระบบฐานข้อมูลเชิงสัมพันธ์) โดยแยกข้อมูลออกเป็น 3 กลุ่มหลัก:
1. **Identity & Security:** `users`, `audit_logs`, `iot_devices`
2. **Farm & Operations:** `farm_plots`, `watering_logs`, `fertilizer_logs`, `harvests`, `finances`, `activities`
3. **Time-Series Telemetry & AI:** `sensor_telemetry`, `ai_risk_assessments`

---

## 2. การออกแบบ Amazon DynamoDB (Single-Table & Time-Series)

| Entity | Partition Key (PK) | Sort Key (SK) | Attributes สำคัญ | GSI / TTL |
|---|---|---|---|---|
| **User Account** | `USER#<user_id>` | `PROFILE` | `email`, `password_hash`, `salt`, `full_name`, `role`, `status` | `GSI1: email` |
| **Farm Plot** | `USER#<user_id>` | `PLOT#<plot_id>` | `code`, `name`, `area_rai`, `trees_count`, `palm_age`, `irrigation_type` (`rain_fed`/`irrigated`) | `GSI1: PLOT#<plot_id>` |
| **IoT Device** | `DEVICE#<device_id>` | `META` | `owner_user_id`, `plot_id`, `secret_hmac_hash`, `status`, `last_seen` | `GSI1: USER#<user_id>` |
| **Sensor Telemetry** | `PLOT#<plot_id>` | `TS#<iso_timestamp>` | `moisture`, `ph`, `n`, `p`, `k`, `rain`, `temp`, `humidity`, `source` | `TTL: +365 days` |
| **AI Risk Assessment** | `PLOT#<plot_id>` | `RISK#<iso_timestamp>` | `readiness_score`, `verdict`, `dose_per_tree_kg`, `rounds_per_day`, `roi_percent` | `TTL: +730 days` |
| **Audit Log** | `USER#<user_id>` | `AUDIT#<iso_timestamp>` | `action`, `ip_address`, `user_agent`, `result` (`SUCCESS`/`DENIED`) | `TTL: +180 days` |

---

## 3. โครงสร้างความสัมพันธ์ข้อมูล (MySQL / Relational Alignment)

- `users (1) ──< (N) farm_plots` (ผูกสิทธิ์ความเป็นเจ้าของด้วย `owner_user_id`)
- `farm_plots (1) ──< (N) iot_devices`
- `farm_plots (1) ──< (N) sensor_telemetry`
- `farm_plots (1) ──< (N) ai_risk_assessments`
- `farm_plots (1) ──< (N) watering_logs`
- `farm_plots (1) ──< (N) fertilizer_logs`
- `farm_plots (1) ──< (N) harvests`
- `users (1) ──< (N) audit_logs`

---

## 4. สถาปัตยกรรมความปลอดภัย (Security Architecture)

### 4.1 Authentication & Password Security
- **Password Hashing:** ห้ามเก็บรหัสผ่านแบบ Plaintext ในฐานข้อมูล — ฝั่ง Backend ใช้ **Argon2id** หรือ **bcrypt** ร่วมกับ Per-user Salt (ส่วนฝั่ง Frontend Prototype ใช้ Salted SHA-256)
- **Token Management:** ออก **JWT (RS256)** ผ่าน Amazon Cognito / Auth Lambda โดยมี Access Token อายุสั้น (15–30 นาที) และ Refresh Token (HttpOnly, Secure Cookie)
- **Brute-Force Protection:** จำกัดจำนวนครั้งการ Login ผิดพลาด (เช่น 5 ครั้งภายใน 15 นาที) ผ่าน AWS WAF / API Gateway Rate Limiting

### 4.2 Authorization & Row-Level Isolation (RBAC)
- กำหนดบทบาทผู้ใช้ 4 ระดับ:
  1. `Owner` (เจ้าของสวน): เข้าถึงและแก้ไขแปลงของตนเองทั้งหมด รวมถึงข้อมูลการเงิน
  2. `Admin` (ผู้จัดการสวน): จัดการแปลง งานสวน เซนเซอร์ และผู้ใช้ในทีม
  3. `Agronomist` (นักวิชาการเกษตร): ดูข้อมูลเซนเซอร์ วิเคราะห์ AI และให้คำแนะนำปุ๋ย/น้ำ
  4. `Staff` (เจ้าหน้าที่ดูแลแปลง): บันทึกกิจกรรม การให้น้ำ และการใส่ปุ๋ย (ไม่สามารถลบแปลงหรือดูบัญชีการเงินรวม)
- **Ownership Check:** ทุกคำขอ `GET / PATCH / DELETE` ใน AWS Lambda ต้องตรวจสอบ `plot.owner_user_id === jwt.sub` เสมอ เพื่อป้องกัน IDOR (Insecure Direct Object Reference)

### 4.3 IoT Device Security (ESP32 / ATD3.5-S3)
- อุปกรณ์ IoT ส่งข้อมูลผ่าน **HTTPS (TLS 1.3)** หรือ **MQTT over TLS (mTLS X.509)**
- แนบ **HMAC-SHA256 Signature** (`x-device-id`, `x-timestamp`, `x-signature`) เพื่อยืนยันตัวตนอุปกรณ์และป้องกัน Replay Attack (ปฏิเสธคำขอที่ timestamp เก่ากว่า 5 นาที)
- ตรวจสอบขอบเขตข้อมูล (Schema & Range Validation) ก่อนบันทึกลง DynamoDB

### 4.4 Data Protection & Monitoring
- **Encryption at Rest:** เปิดใช้งาน AWS KMS (AES-256) บน Amazon DynamoDB, Amazon S3 และ Amazon SNS
- **Audit & Observability:** บันทึกเหตุการณ์สำคัญ (Login, เปลี่ยนรหัสผ่าน, แก้ไขข้อมูลสวน, การเข้าถึงที่ถูกปฏิเสธ) ลงตาราง `audit_logs` และติดตาม Alert ผ่าน **Amazon CloudWatch**
