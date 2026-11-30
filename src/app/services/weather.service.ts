import { Injectable, signal, computed } from '@angular/core';
import { WeatherData, HourlyWeatherForecast } from '../models/weather.model';
import { SensorSimulationService } from './sensor-simulation.service';

@Injectable({
  providedIn: 'root'
})
export class WeatherService {
  private weatherSignal = signal<WeatherData>({
    city: 'กาญจนดิษฐ์',
    province: 'สุราษฎร์ธานี',
    country: 'ประเทศไทย',
    temperature: 31.4,
    feelsLike: 35.8,
    humidity: 68.2,
    rainfallMm: 0.0,
    popRain: 35,
    windSpeedKmh: 14.5,
    windDirection: 'ตะวันออกเฉียงใต้ (SE)',
    uvIndex: 7,
    airPressureHpa: 1010.5,
    conditionTh: 'มีเมฆบางส่วน แดดสลับร่ม',
    conditionIcon: 'partly_cloudy_day',
    isSimulatedDemo: true,
    lastUpdated: new Date().toISOString(),
    hourlyForecast: [],
    summaryInsight: 'ความชื้นในบรรยากาศเหมาะสม ฝนอาจตกเล็กน้อยช่วงค่ำ (35%) ไม่กระทบการปฏิบัติงานในแปลง'
  });

  public readonly weather = this.weatherSignal.asReadonly();

  constructor(private sensorSim: SensorSimulationService) {
    this.generateHourlyForecast();
  }

  public generateHourlyForecast() {
    const hours: HourlyWeatherForecast[] = [];
    const now = new Date();
    const baseHour = now.getHours();

    for (let i = 1; i <= 12; i++) {
      const h = (baseHour + i) % 24;
      const timeStr = `${h.toString().padStart(2, '0')}:00`;
      
      let pop = 25;
      let rainMm = 0;
      let cond: HourlyWeatherForecast['condition'] = 'มีเมฆบางส่วน';
      let icon = 'partly_cloudy_day';
      let temp = 30.5 - (i > 3 ? (i - 3) * 0.8 : 0);

      if (h >= 19 && h <= 23) {
        pop = 65;
        rainMm = 2.4;
        cond = 'ฝนตกปานกลาง';
        icon = 'rainy';
        temp = 26.5;
      } else if (h >= 0 && h <= 5) {
        pop = 20;
        rainMm = 0;
        cond = 'มีเมฆบางส่วน';
        icon = 'bedtime';
        temp = 24.8;
      } else if (h >= 6 && h <= 11) {
        pop = 15;
        cond = 'แดดจัด';
        icon = 'sunny';
        temp = 29.0 + (h - 6) * 0.8;
      }

      hours.push({
        time: timeStr,
        temperature: Number(temp.toFixed(1)),
        humidity: Math.min(95, Math.max(55, Math.round(75 - (temp - 25) * 2))),
        rainfallMm: rainMm,
        popRain: pop,
        condition: cond,
        icon
      });
    }

    this.weatherSignal.update(w => ({
      ...w,
      lastUpdated: new Date().toISOString(),
      hourlyForecast: hours
    }));
  }

  // Refresh weather state based on live simulation ticks
  public syncWithSimulation(temp: number, hum: number, rain: number) {
    this.weatherSignal.update(w => {
      let condTh = 'มีเมฆบางส่วน';
      let condIcon = 'partly_cloudy_day';
      let pop = 30;

      if (rain > 5) {
        condTh = 'ฝนฟ้าคะนอง';
        condIcon = 'thunderstorm';
        pop = 95;
      } else if (rain > 0.5) {
        condTh = 'ฝนตกปรอยๆ ถึงปานกลาง';
        condIcon = 'rainy';
        pop = 80;
      } else if (temp > 33) {
        condTh = 'แดดจัด อากาศร้อนจัด';
        condIcon = 'sunny';
        pop = 10;
      }

      return {
        ...w,
        temperature: temp,
        humidity: hum,
        rainfallMm: rain,
        conditionTh: condTh,
        conditionIcon: condIcon,
        popRain: pop,
        lastUpdated: new Date().toISOString()
      };
    });
  }
}
