import { 
  Component, 
  inject, 
  OnInit, 
  OnDestroy, 
  AfterViewInit, 
  ViewChild, 
  ElementRef, 
  effect, 
  computed 
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Chart, registerables } from 'chart.js';

import { SensorSimulationService } from '../../services/sensor-simulation.service';
import { FarmService } from '../../services/farm.service';
import { ProductionService } from '../../services/production.service';
import { FinanceService } from '../../services/finance.service';
import { WeatherService } from '../../services/weather.service';
import { AiPredictionService } from '../../services/ai-prediction.service';
import { ActivityService } from '../../services/activity.service';
import { WaterFertilizerService } from '../../services/water-fertilizer.service';

Chart.register(...registerables);

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, DecimalPipe, FormsModule],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit, AfterViewInit, OnDestroy {
  public sensorSim = inject(SensorSimulationService);
  public farmService = inject(FarmService);
  public prodService = inject(ProductionService);
  public finService = inject(FinanceService);
  public weatherService = inject(WeatherService);
  public aiService = inject(AiPredictionService);
  public actService = inject(ActivityService);
  public wfService = inject(WaterFertilizerService);

  @ViewChild('moistureChartRef') moistureCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('tempHumChartRef') tempHumCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('rainChartRef') rainCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('trendChartRef') trendCanvas!: ElementRef<HTMLCanvasElement>;

  private moistureChart: Chart | null = null;
  private tempHumChart: Chart | null = null;
  private rainChart: Chart | null = null;
  private trendChart: Chart | null = null;

  // Sensor Quick Getters
  public soilMoisture = computed(() => {
    return this.sensorSim.sensors().find(s => s.type === 'soil_moisture')?.value ?? 0;
  });

  public soilPh = computed(() => {
    return this.sensorSim.sensors().find(s => s.type === 'soil_ph')?.value ?? 0;
  });

  public temp = computed(() => {
    return this.sensorSim.sensors().find(s => s.type === 'temperature')?.value ?? 0;
  });

  public humidity = computed(() => {
    return this.sensorSim.sensors().find(s => s.type === 'humidity')?.value ?? 0;
  });

  public rainfall = computed(() => {
    return this.sensorSim.sensors().find(s => s.type === 'rainfall')?.value ?? 0;
  });

  public soilN = computed(() => {
    return this.sensorSim.sensors().find(s => s.type === 'soil_n')?.value ?? 42;
  });

  public soilP = computed(() => {
    return this.sensorSim.sensors().find(s => s.type === 'soil_p')?.value ?? 28;
  });

  public soilK = computed(() => {
    return this.sensorSim.sensors().find(s => s.type === 'soil_k')?.value ?? 115;
  });

  public isEditingPalmPrice = false;
  public palmPriceInput = 7.20;

  public startEditPalmPrice() {
    this.palmPriceInput = this.prodService.referencePalmPrice();
    this.isEditingPalmPrice = true;
  }

  public savePalmPrice() {
    if (this.palmPriceInput > 0) {
      this.prodService.updateReferencePalmPrice(this.palmPriceInput);
    }
    this.isEditingPalmPrice = false;
  }

  public filteredWeightKg = computed(() => {
    const plot = this.farmService.selectedPlot();
    if (!plot) return this.prodService.totalWeightKg();
    return this.prodService.harvests()
      .filter(h => h.plotId === plot.id)
      .reduce((sum, h) => sum + h.weightKg, 0);
  });

  public filteredRevenue = computed(() => {
    const plot = this.farmService.selectedPlot();
    if (!plot) return this.prodService.totalRevenue();
    return this.prodService.harvests()
      .filter(h => h.plotId === plot.id)
      .reduce((sum, h) => sum + h.totalAmount, 0);
  });

  public onPlotSelectionChange(plotId: string) {
    this.farmService.selectPlot(plotId);
    const plot = this.farmService.selectedPlot();
    if (plot?.irrigationType) {
      this.wfService.setFarmWaterMode(plot.irrigationType);
    }
  }

  public onlineSensorsCount = computed(() => {
    return this.sensorSim.sensors().filter(s => s.online).length;
  });

  constructor() {
    effect(() => {
      const history = this.sensorSim.history();
      if (this.moistureChart && history.length > 0) {
        this.updateChartsWithHistory(history);
      }
    });
  }

  ngOnInit() {}

  ngAfterViewInit() {
    this.initCharts();
  }

  ngOnDestroy() {
    this.destroyCharts();
  }

  private initCharts() {
    const history = this.sensorSim.history();
    const labels = history.map(h => h.timeLabel);

    // 1. 24h Soil Moisture Chart (Clean Light Canvas)
    if (this.moistureCanvas) {
      const ctx = this.moistureCanvas.nativeElement.getContext('2d');
      if (ctx) {
        const gradient = ctx.createLinearGradient(0, 0, 0, 220);
        gradient.addColorStop(0, 'rgba(5, 150, 105, 0.28)');
        gradient.addColorStop(1, 'rgba(5, 150, 105, 0.01)');

        this.moistureChart = new Chart(ctx, {
          type: 'line',
          data: {
            labels,
            datasets: [
              {
                label: 'ความชื้นในดิน (%)',
                data: history.map(h => h.soilMoisture),
                borderColor: '#059669',
                borderWidth: 2.5,
                backgroundColor: gradient,
                fill: true,
                tension: 0.35,
                pointRadius: 2,
                pointHoverRadius: 5,
                pointBackgroundColor: '#059669'
              }
            ]
          },
          options: this.getChartOptions('%', 20, 80)
        });
      }
    }

    // 2. Temp & Humidity Dual Chart
    if (this.tempHumCanvas) {
      const ctx = this.tempHumCanvas.nativeElement.getContext('2d');
      if (ctx) {
        this.tempHumChart = new Chart(ctx, {
          type: 'line',
          data: {
            labels,
            datasets: [
              {
                label: 'อุณหภูมิ (°C)',
                data: history.map(h => h.temperature),
                borderColor: '#d97706',
                borderWidth: 2,
                tension: 0.3,
                yAxisID: 'y',
                pointRadius: 1
              },
              {
                label: 'ความชื้นสัมพัทธ์ (%)',
                data: history.map(h => h.humidity),
                borderColor: '#0284c7',
                borderWidth: 2,
                tension: 0.3,
                yAxisID: 'y1',
                pointRadius: 1
              }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            plugins: {
              legend: {
                labels: { color: '#334155', font: { family: 'Prompt', size: 11, weight: 'bold' as const } }
              }
            },
            scales: {
              x: {
                grid: { color: 'rgba(0,0,0,0.05)' },
                ticks: { color: '#64748b', font: { size: 10 }, maxTicksLimit: 8 }
              },
              y: {
                type: 'linear',
                display: true,
                position: 'left',
                grid: { color: 'rgba(0,0,0,0.05)' },
                ticks: { color: '#b45309', callback: val => `${val}°C` }
              },
              y1: {
                type: 'linear',
                display: true,
                position: 'right',
                grid: { drawOnChartArea: false },
                ticks: { color: '#0369a1', callback: val => `${val}%` }
              }
            }
          }
        });
      }
    }

    // 3. Rainfall Bar Chart
    if (this.rainCanvas) {
      const ctx = this.rainCanvas.nativeElement.getContext('2d');
      if (ctx) {
        this.rainChart = new Chart(ctx, {
          type: 'bar',
          data: {
            labels,
            datasets: [
              {
                label: 'ปริมาณฝนสะสม (mm)',
                data: history.map(h => h.rainfall),
                backgroundColor: 'rgba(2, 132, 199, 0.7)',
                borderColor: '#0284c7',
                borderWidth: 1,
                borderRadius: 4
              }
            ]
          },
          options: this.getChartOptions('mm', 0, 30)
        });
      }
    }

    // 4. Moisture Dynamics & 6h Forecast Trend
    if (this.trendCanvas) {
      const ctx = this.trendCanvas.nativeElement.getContext('2d');
      if (ctx) {
        const pred = this.aiService.getPredictionState();
        const futureLabels = pred.forecast6Hours.map(s => `+${s.hourOffset}h (${s.timeLabel})`);

        this.trendChart = new Chart(ctx, {
          type: 'line',
          data: {
            labels: futureLabels,
            datasets: [
              {
                label: 'พยากรณ์ความชื้น AI (%)',
                data: pred.forecast6Hours.map(s => s.predictedMoisture),
                borderColor: '#7c3aed',
                backgroundColor: 'rgba(124, 58, 237, 0.12)',
                borderDash: [5, 5],
                fill: true,
                tension: 0.35,
                borderWidth: 2.5,
                pointRadius: 4,
                pointBackgroundColor: '#7c3aed'
              },
              {
                label: 'เกณฑ์ความชื้นเหมาะสมต่ำสุด (40%)',
                data: futureLabels.map(() => 40),
                borderColor: '#dc2626',
                borderWidth: 1.5,
                borderDash: [3, 3],
                pointRadius: 0
              }
            ]
          },
          options: this.getChartOptions('%', 20, 80)
        });
      }
    }
  }

  private updateChartsWithHistory(history: any[]) {
    const labels = history.map(h => h.timeLabel);

    if (this.moistureChart) {
      this.moistureChart.data.labels = labels;
      this.moistureChart.data.datasets[0].data = history.map(h => h.soilMoisture);
      this.moistureChart.update('none');
    }

    if (this.tempHumChart) {
      this.tempHumChart.data.labels = labels;
      this.tempHumChart.data.datasets[0].data = history.map(h => h.temperature);
      this.tempHumChart.data.datasets[1].data = history.map(h => h.humidity);
      this.tempHumChart.update('none');
    }

    if (this.rainChart) {
      this.rainChart.data.labels = labels;
      this.rainChart.data.datasets[0].data = history.map(h => h.rainfall);
      this.rainChart.update('none');
    }

    if (this.trendChart) {
      const pred = this.aiService.getPredictionState();
      this.trendChart.data.datasets[0].data = pred.forecast6Hours.map(s => s.predictedMoisture);
      this.trendChart.update('none');
    }
  }

  private getChartOptions(unit: string, minVal?: number, maxVal?: number) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          labels: { color: '#334155', font: { family: 'Prompt', size: 11, weight: 'bold' as const } }
        }
      },
      scales: {
        x: {
          grid: { color: 'rgba(0,0,0,0.05)' },
          ticks: { color: '#64748b', font: { size: 10 }, maxTicksLimit: 8 }
        },
        y: {
          min: minVal,
          max: maxVal,
          grid: { color: 'rgba(0,0,0,0.05)' },
          ticks: {
            color: '#475569',
            callback: (val: any) => `${val} ${unit}`
          }
        }
      }
    };
  }

  private destroyCharts() {
    this.moistureChart?.destroy();
    this.tempHumChart?.destroy();
    this.rainChart?.destroy();
    this.trendChart?.destroy();
  }
}
