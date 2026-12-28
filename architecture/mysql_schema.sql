-- ============================================================================
-- SMART PALM DATABASE SCHEMA (MySQL 8.0 / MariaDB)
-- Smart Oil Palm Plantation Management System (Multi-User & Security Ready)
-- ระบบบริหารจัดการสวนปาล์มน้ำมันอัจฉริยะด้วย AI และ IoT
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `smart_palm_db`
DEFAULT CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE `smart_palm_db`;

-- ----------------------------------------------------------------------------
-- Table 1: users (บัญชีผู้ใช้งานและสิทธิ์การเข้าถึง RBAC)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `email` VARCHAR(191) NOT NULL UNIQUE,
    `password_hash` VARCHAR(255) NOT NULL COMMENT 'Argon2id / bcrypt hash (ห้ามเก็บ plaintext)',
    `password_salt` VARCHAR(64) NOT NULL,
    `full_name` VARCHAR(150) NOT NULL,
    `role` ENUM('owner', 'admin', 'agronomist', 'staff') NOT NULL DEFAULT 'owner',
    `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
    `failed_login_attempts` INT UNSIGNED NOT NULL DEFAULT 0,
    `locked_until` TIMESTAMP NULL,
    `last_login_at` TIMESTAMP NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX `idx_users_email` (`email`),
    INDEX `idx_users_role` (`role`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='ตารางบัญชีผู้ใช้งานและสิทธิ์ RBAC';

-- ----------------------------------------------------------------------------
-- Table 2: user_sessions (จัดการ Refresh Token และการเพิกถอนเซสชัน)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `user_sessions` (
    `id` VARCHAR(64) NOT NULL PRIMARY KEY,
    `user_id` VARCHAR(50) NOT NULL,
    `refresh_token_hash` VARCHAR(255) NOT NULL,
    `ip_address` VARCHAR(45) NULL,
    `user_agent` VARCHAR(255) NULL,
    `expires_at` TIMESTAMP NOT NULL,
    `revoked_at` TIMESTAMP NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE,
    INDEX `idx_sessions_user` (`user_id`),
    INDEX `idx_sessions_expires` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='ตารางเซสชันและความปลอดภัย Token';

-- ----------------------------------------------------------------------------
-- Table 3: audit_logs (บันทึกประวัติความปลอดภัยและการเข้าถึงข้อมูล)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `audit_logs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `user_id` VARCHAR(50) NULL,
    `email` VARCHAR(191) NOT NULL,
    `action` ENUM('LOGIN_SUCCESS', 'LOGIN_FAILED', 'REGISTER', 'PASSWORD_CHANGE', 'PASSWORD_RESET', 'PROFILE_UPDATE', 'LOGOUT', 'DATA_ACCESS_DENIED') NOT NULL,
    `target_entity` VARCHAR(100) NULL,
    `ip_address` VARCHAR(45) NULL,
    `result` ENUM('SUCCESS', 'FAILED', 'DENIED') NOT NULL DEFAULT 'SUCCESS',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_audit_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    INDEX `idx_audit_user_time` (`user_id`, `created_at`),
    INDEX `idx_audit_action` (`action`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='ตารางบันทึก Audit Log ด้านความปลอดภัย';

-- ----------------------------------------------------------------------------
-- Table 4: farm_plots (ข้อมูลแปลงปลูกปาล์มน้ำมัน ผูกสิทธิ์เจ้าของสวน)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `farm_plots` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `owner_user_id` VARCHAR(50) NOT NULL COMMENT 'FK เจ้าของแปลง (Row-Level Security)',
    `code` VARCHAR(50) NOT NULL UNIQUE COMMENT 'รหัสแปลง เช่น P-SURAT-01',
    `name` VARCHAR(150) NOT NULL COMMENT 'ชื่อแปลงสวน เช่น แปลงสุวรรณปาล์ม',
    `area_rai` DECIMAL(8, 2) NOT NULL COMMENT 'ขนาดพื้นที่แปลง (ไร่)',
    `trees_count` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT 'จำนวนต้นปาล์มทั้งหมดในแปลง',
    `palm_age_years` DECIMAL(4, 1) NOT NULL DEFAULT 0.0 COMMENT 'อายุต้นปาล์มเฉลี่ย (ปี)',
    `palm_variety` VARCHAR(100) NOT NULL DEFAULT 'Tenera' COMMENT 'สายพันธุ์ปาล์มน้ำมัน เช่น สุราษฎร์ธานี 7',
    `soil_type` VARCHAR(100) NOT NULL DEFAULT 'ดินร่วนปนทราย' COMMENT 'ลักษณะทางกายภาพของดิน',
    `irrigation_type` ENUM('rain_fed', 'irrigated') NOT NULL DEFAULT 'rain_fed' COMMENT 'อาศัยน้ำฝน หรือ มีระบบให้น้ำ',
    `location` VARCHAR(255) NOT NULL COMMENT 'ที่ตั้งแปลง ตำบล อำเภอ จังหวัด',
    `latitude` DECIMAL(10, 7) NULL COMMENT 'พิกัดละติจูด',
    `longitude` DECIMAL(10, 7) NULL COMMENT 'พิกัดลองจิจูด',
    `status` ENUM('optimal', 'attention', 'dry') NOT NULL DEFAULT 'optimal',
    `notes` TEXT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_plots_owner` FOREIGN KEY (`owner_user_id`) REFERENCES `users` (`id`) ON DELETE RESTRICT,
    INDEX `idx_plot_owner` (`owner_user_id`),
    INDEX `idx_plot_code` (`code`),
    INDEX `idx_plot_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='ตารางเก็บข้อมูลแปลงปลูกปาล์มน้ำมัน';

-- ----------------------------------------------------------------------------
-- Table 5: iot_devices (ข้อมูลอุปกรณ์โหนดเซนเซอร์ ESP32 / ATD3.5-S3)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `iot_devices` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `device_id` VARCHAR(50) NOT NULL UNIQUE COMMENT 'เช่น ESP32-PALM-001',
    `farm_plot_id` VARCHAR(50) NOT NULL COMMENT 'FK เชื่อมโยงกับ farm_plots',
    `device_name` VARCHAR(150) NOT NULL COMMENT 'ชื่ออุปกรณ์โหนด',
    `hardware_model` VARCHAR(100) NOT NULL DEFAULT 'ATD3.5-S3 (ESP32-S3)',
    `firmware_version` VARCHAR(50) NOT NULL DEFAULT 'v2.5.0',
    `mac_address` VARCHAR(30) NOT NULL UNIQUE,
    `device_hmac_secret_hash` VARCHAR(255) NULL COMMENT 'Hash ของกุญแจ HMAC-SHA256 สำหรับยืนยันตัวตนอุปกรณ์',
    `ip_address` VARCHAR(45) NULL,
    `connection_channel` ENUM('WiFi 2.4GHz', '4G LTE-M / NB-IoT', 'LoRaWAN') NOT NULL DEFAULT 'WiFi 2.4GHz',
    `status` ENUM('online', 'offline', 'simulation_mock') NOT NULL DEFAULT 'simulation_mock',
    `battery_voltage` DECIMAL(4, 2) NULL,
    `battery_percent` INT UNSIGNED NULL DEFAULT 100,
    `rssi_signal` INT NULL DEFAULT -65,
    `mqtt_topic` VARCHAR(200) NULL,
    `last_ping_at` TIMESTAMP NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT `fk_devices_plot` FOREIGN KEY (`farm_plot_id`) REFERENCES `farm_plots` (`id`) ON DELETE CASCADE,
    INDEX `idx_device_plot` (`farm_plot_id`),
    INDEX `idx_device_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='ตารางอุปกรณ์ไมโครคอนโทรลเลอร์ IoT';

-- ----------------------------------------------------------------------------
-- Table 6: sensor_telemetry_logs (บันทึกข้อมูลเทเลเมตรีจากเซนเซอร์ IoT + NPK)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `sensor_telemetry_logs` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `device_id` VARCHAR(50) NOT NULL,
    `farm_plot_id` VARCHAR(50) NOT NULL,
    `soil_moisture` DECIMAL(5, 2) NOT NULL COMMENT 'ความชื้นในดิน (%)',
    `soil_ph` DECIMAL(4, 2) NOT NULL COMMENT 'ค่า pH ในดิน',
    `soil_n` DECIMAL(6, 2) NULL COMMENT 'ไนโตรเจน N (mg/kg)',
    `soil_p` DECIMAL(6, 2) NULL COMMENT 'ฟอสฟอรัส P (mg/kg)',
    `soil_k` DECIMAL(6, 2) NULL COMMENT 'โพแทสเซียม K (mg/kg)',
    `rainfall` DECIMAL(6, 2) NOT NULL DEFAULT 0.00 COMMENT 'ปริมาณน้ำฝนสะสม (mm)',
    `temperature` DECIMAL(4, 1) NOT NULL COMMENT 'อุณหภูมิอากาศ (°C)',
    `humidity` DECIMAL(5, 2) NOT NULL COMMENT 'ความชื้นสัมพัทธ์ (% RH)',
    `source` ENUM('simulation', 'live_esp32', 'manual_test_kit') NOT NULL DEFAULT 'simulation',
    `recorded_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_telemetry_plot` FOREIGN KEY (`farm_plot_id`) REFERENCES `farm_plots` (`id`) ON DELETE CASCADE,
    INDEX `idx_telemetry_device_time` (`device_id`, `recorded_at`),
    INDEX `idx_telemetry_plot_time` (`farm_plot_id`, `recorded_at`),
    INDEX `idx_telemetry_time` (`recorded_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='ตารางบันทึกค่าเซนเซอร์ตามเวลา (Time-Series)';

-- ----------------------------------------------------------------------------
-- Table 7: ai_predictions (ประวัติผลการพยากรณ์ความชื้นและการประเมินความเสี่ยง AI)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `ai_predictions` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `farm_plot_id` VARCHAR(50) NOT NULL,
    `algorithm` ENUM('linear_regression', 'random_forest', 'gradient_boosting') NOT NULL,
    `data_source_mode` ENUM('model_a_iot', 'model_b_weather') NOT NULL DEFAULT 'model_b_weather',
    `current_moisture` DECIMAL(5, 2) NOT NULL,
    `predicted_6h` DECIMAL(5, 2) NOT NULL,
    `readiness_score` INT UNSIGNED NULL COMMENT 'คะแนนความพร้อมใส่ปุ๋ย 0-100%',
    `verdict_level` ENUM('APPLY_NOW', 'CAUTION', 'DO_NOT_APPLY') NULL,
    `dose_per_tree_kg` DECIMAL(4, 2) NULL,
    `rounds_per_day` TINYINT UNSIGNED NULL,
    `roi_percent` DECIMAL(6, 2) NULL,
    `mae_score` DECIMAL(4, 2) NULL,
    `rmse_score` DECIMAL(4, 2) NULL,
    `r2_score` DECIMAL(5, 3) NULL,
    `watering_advice` TEXT NOT NULL,
    `is_demo_prediction` BOOLEAN NOT NULL DEFAULT TRUE,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_pred_plot` FOREIGN KEY (`farm_plot_id`) REFERENCES `farm_plots` (`id`) ON DELETE CASCADE,
    INDEX `idx_pred_plot_time` (`farm_plot_id`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='ตารางผลลัพธ์พยากรณ์และการประเมินความเสี่ยง AI';

-- ----------------------------------------------------------------------------
-- Table 8: watering_logs (ประวัติการให้น้ำในแปลง)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `watering_logs` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `farm_plot_id` VARCHAR(50) NOT NULL,
    `created_by_user_id` VARCHAR(50) NULL,
    `date` DATE NOT NULL,
    `time` TIME NOT NULL,
    `duration_minutes` INT UNSIGNED NOT NULL,
    `water_volume_liters` DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    `method` VARCHAR(100) NOT NULL DEFAULT 'สปริงเกอร์เหวี่ยงรอบโคน',
    `before_moisture_percent` DECIMAL(5, 2) NOT NULL,
    `after_moisture_percent` DECIMAL(5, 2) NULL,
    `operator` VARCHAR(100) NOT NULL,
    `notes` TEXT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_water_plot` FOREIGN KEY (`farm_plot_id`) REFERENCES `farm_plots` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_water_user` FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    INDEX `idx_water_date` (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table 9: fertilizer_logs (ประวัติการใส่ปุ๋ยในแปลง)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `fertilizer_logs` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `farm_plot_id` VARCHAR(50) NOT NULL,
    `created_by_user_id` VARCHAR(50) NULL,
    `date` DATE NOT NULL,
    `fertilizer_type` VARCHAR(150) NOT NULL,
    `amount_kg` DECIMAL(8, 2) NOT NULL,
    `application_method` VARCHAR(100) NOT NULL,
    `soil_ph_at_application` DECIMAL(4, 2) NOT NULL,
    `rainfall_last_24h` DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    `rainfall_forecast_next_24h` DECIMAL(6, 2) NOT NULL DEFAULT 0.00,
    `operator` VARCHAR(100) NOT NULL,
    `notes` TEXT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_fert_plot` FOREIGN KEY (`farm_plot_id`) REFERENCES `farm_plots` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_fert_user` FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    INDEX `idx_fert_date` (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table 10: harvest_records (ประวัติการเก็บเกี่ยวผลผลิตปาล์มน้ำมัน)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `harvest_records` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `farm_plot_id` VARCHAR(50) NOT NULL,
    `created_by_user_id` VARCHAR(50) NULL,
    `date` DATE NOT NULL,
    `weight_kg` DECIMAL(10, 2) NOT NULL,
    `price_per_kg` DECIMAL(6, 2) NOT NULL,
    `total_amount` DECIMAL(12, 2) NOT NULL,
    `buyer_name` VARCHAR(150) NOT NULL,
    `oil_percentage` DECIMAL(4, 1) NULL,
    `quality_grade` ENUM('A', 'B', 'C') NOT NULL DEFAULT 'A',
    `notes` TEXT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_harvest_plot` FOREIGN KEY (`farm_plot_id`) REFERENCES `farm_plots` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_harvest_user` FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    INDEX `idx_harvest_date` (`date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table 11: financial_transactions (บันทึกรายรับ - รายจ่าย)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `financial_transactions` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `created_by_user_id` VARCHAR(50) NULL,
    `date` DATE NOT NULL,
    `type` ENUM('income', 'expense') NOT NULL,
    `category` VARCHAR(50) NOT NULL,
    `category_name_th` VARCHAR(100) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `farm_plot_id` VARCHAR(50) NULL,
    `description` VARCHAR(255) NOT NULL,
    `reference_number` VARCHAR(100) NULL,
    `payment_method` ENUM('โอนเงิน', 'เงินสด', 'เช็ค') NOT NULL DEFAULT 'โอนเงิน',
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_fin_plot` FOREIGN KEY (`farm_plot_id`) REFERENCES `farm_plots` (`id`) ON DELETE SET NULL,
    CONSTRAINT `fk_fin_user` FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    INDEX `idx_fin_date` (`date`),
    INDEX `idx_fin_type` (`type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- Table 12: farm_activities (กิจกรรมและกำหนดการงานสวน)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `farm_activities` (
    `id` VARCHAR(50) NOT NULL PRIMARY KEY,
    `farm_plot_id` VARCHAR(50) NOT NULL,
    `created_by_user_id` VARCHAR(50) NULL,
    `title` VARCHAR(200) NOT NULL,
    `category` ENUM('watering', 'fertilizing', 'weeding', 'sensor_check', 'harvest', 'pruning', 'pest_control') NOT NULL,
    `category_name_th` VARCHAR(100) NOT NULL,
    `scheduled_date` DATE NOT NULL,
    `due_date` DATE NULL,
    `status` ENUM('pending', 'in_progress', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
    `priority` ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
    `assigned_to` VARCHAR(150) NOT NULL,
    `notes` TEXT NULL,
    `completed_at` TIMESTAMP NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT `fk_act_plot` FOREIGN KEY (`farm_plot_id`) REFERENCES `farm_plots` (`id`) ON DELETE CASCADE,
    CONSTRAINT `fk_act_user` FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
    INDEX `idx_act_scheduled` (`scheduled_date`),
    INDEX `idx_act_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
