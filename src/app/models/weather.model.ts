export interface HourlyWeatherForecast {
  time: string; // "19:00", "20:00"
  temperature: number; // °C
  humidity: number; // %
  rainfallMm: number; // mm
  popRain: number; // Probability of precipitation %
  condition: 'แดดจัด' | 'มีเมฆบางส่วน' | 'เมฆครึ้ม' | 'ฝนฟ้าคะนอง' | 'ฝนตกปานกลาง';
  icon: string;
}

export interface WeatherData {
  city: string;
  province: string;
  country: string;
  temperature: number;
  feelsLike: number;
  humidity: number;
  rainfallMm: number;
  popRain: number; // โอกาสเกิดฝน %
  windSpeedKmh: number;
  windDirection: string;
  uvIndex: number;
  airPressureHpa: number;
  conditionTh: string;
  conditionIcon: string;
  isSimulatedDemo: boolean;
  lastUpdated: string;
  hourlyForecast: HourlyWeatherForecast[];
  summaryInsight: string;
}
