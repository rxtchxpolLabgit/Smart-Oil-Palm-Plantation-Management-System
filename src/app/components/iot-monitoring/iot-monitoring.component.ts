import { Component, inject, ViewChild, ElementRef, AfterViewInit, OnDestroy, effect } from '@angular/core';
import { CommonModule, DecimalPipe, DatePipe } from '@angular/common';
import { Chart, registerables } from 'chart.js';
import { SensorSimulationService } from '../../services/sensor-simulation.service';
import { SensorItem } from '../../models/sensor.model';
import { ToastService } from '../../services/toast.service';

Chart.register(...registerables);

@Component({
  selector: 'app-iot-monitoring',
  standalone: true,
  imports: [CommonModule, DecimalPipe, DatePipe],
  templateUrl: './iot-monitoring.component.html',
  styleUrls: ['./iot-monitoring.component.scss']
})
export class IotMonitoringComponent implements AfterViewInit, OnDestroy {
  public sensorSim = inject(SensorSimulationService);
  public toastService = inject(ToastService);

  @ViewChild('modalHistoryChartRef') modalChartCanvas?: ElementRef<HTMLCanvasElement>;
  private modalChart: Chart | null = null;

  constructor() {
    effect(() => {
      const sensor = this.sensorSim.selectedSensor();
      if (sensor && this.modalChartCanvas) {
        setTimeout(() => this.renderModalChart(sensor), 50);
      }
    });
  }

  ngAfterViewInit() {}

  ngOnDestroy() {
    this.modalChart?.destroy();
  }

  openDetail(sensor: SensorItem) {
    this.sensorSim.openSensorDetail(sensor);
    setTimeout(() => {
      this.renderModalChart(sensor);
    }, 100);
  }

  closeDetail() {
    this.modalChart?.destroy();
    this.modalChart = null;
    this.sensorSim.closeSensorDetail();
  }

  renderModalChart(sensor: SensorItem) {
    this.modalChart?.destroy();
    if (!this.modalChartCanvas) return;

    const ctx = this.modalChartCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    const history = this.sensorSim.history();
    const labels = history.map(h => h.timeLabel);

    let dataPoints: number[] = [];
    let color = '#059669';

    if (sensor.type === 'soil_moisture') {
      dataPoints = history.map(h => h.soilMoisture);
      color = '#059669';
    } else if (sensor.type === 'soil_ph') {
      dataPoints = history.map(h => h.soilPh);
      color = '#d97706';
    } else if (sensor.type === 'rainfall') {
      dataPoints = history.map(h => h.rainfall);
      color = '#0284c7';
    } else if (sensor.type === 'temperature') {
      dataPoints = history.map(h => h.temperature);
      color = '#ea580c';
    } else if (sensor.type === 'humidity') {
      dataPoints = history.map(h => h.humidity);
      color = '#7c3aed';
    }

    const gradient = ctx.createLinearGradient(0, 0, 0, 220);
    gradient.addColorStop(0, `${color}33`);
    gradient.addColorStop(1, `${color}00`);

    this.modalChart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: `${sensor.nameTh} (${sensor.unit})`,
            data: dataPoints,
            borderColor: color,
            backgroundColor: gradient,
            borderWidth: 2.5,
            fill: true,
            tension: 0.35,
            pointRadius: 2,
            pointBackgroundColor: color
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
            ticks: { color: '#64748b', maxTicksLimit: 8 }
          },
          y: {
            grid: { color: 'rgba(0,0,0,0.05)' },
            ticks: { color: '#475569' }
          }
        }
      }
    });
  }
}
