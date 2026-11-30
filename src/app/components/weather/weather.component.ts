import { Component, inject, ViewChild, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { Chart, registerables } from 'chart.js';
import { WeatherService } from '../../services/weather.service';
import { SensorSimulationService } from '../../services/sensor-simulation.service';
import { ToastService } from '../../services/toast.service';

Chart.register(...registerables);

@Component({
  selector: 'app-weather',
  standalone: true,
  imports: [CommonModule, DatePipe],
  templateUrl: './weather.component.html',
  styleUrls: ['./weather.component.scss']
})
export class WeatherComponent implements AfterViewInit, OnDestroy {
  public weatherService = inject(WeatherService);
  public sensorSim = inject(SensorSimulationService);
  public toastService = inject(ToastService);

  @ViewChild('weatherTrendsCanvas') trendsCanvas!: ElementRef<HTMLCanvasElement>;
  private trendChart: Chart | null = null;

  ngAfterViewInit() {
    this.initWeatherTrendChart();
  }

  ngOnDestroy() {
    this.trendChart?.destroy();
  }

  refreshWeatherData() {
    this.weatherService.generateHourlyForecast();
    this.initWeatherTrendChart();
    this.toastService.success('อัปเดตสภาพอากาศ', 'รีเฟรชข้อมูลพยากรณ์อากาศจำลองเรียบร้อยแล้ว');
  }

  private initWeatherTrendChart() {
    this.trendChart?.destroy();
    if (!this.trendsCanvas) return;
    const ctx = this.trendsCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    const hourly = this.weatherService.weather().hourlyForecast;
    const labels = hourly.map(h => h.time);

    this.trendChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'อุณหภูมิ (°C)',
            data: hourly.map(h => h.temperature),
            borderColor: '#d97706',
            borderWidth: 2.5,
            tension: 0.35,
            yAxisID: 'yTemp',
            pointRadius: 3,
            pointBackgroundColor: '#d97706'
          },
          {
            label: 'โอกาสเกิดฝน (PoP %)',
            data: hourly.map(h => h.popRain),
            borderColor: '#0284c7',
            backgroundColor: 'rgba(2, 132, 199, 0.12)',
            borderWidth: 2,
            tension: 0.3,
            fill: true,
            yAxisID: 'yPop',
            pointRadius: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#334155', font: { family: 'Prompt', weight: 'bold' } } }
        },
        scales: {
          x: {
            grid: { color: 'rgba(0,0,0,0.05)' },
            ticks: { color: '#64748b' }
          },
          yTemp: {
            position: 'left',
            grid: { color: 'rgba(0,0,0,0.05)' },
            ticks: { color: '#b45309', callback: v => `${v}°C` }
          },
          yPop: {
            position: 'right',
            min: 0,
            max: 100,
            grid: { drawOnChartArea: false },
            ticks: { color: '#0369a1', callback: v => `${v}%` }
          }
        }
      }
    });
  }
}
