import { Component, inject, ViewChild, ElementRef, AfterViewInit, OnDestroy, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, registerables } from 'chart.js';
import { AiPredictionService } from '../../services/ai-prediction.service';
import { SensorSimulationService } from '../../services/sensor-simulation.service';
import { ModelAlgorithm } from '../../models/ai-prediction.model';
import { ToastService } from '../../services/toast.service';

Chart.register(...registerables);

@Component({
  selector: 'app-ai-prediction',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './ai-prediction.component.html',
  styleUrls: ['./ai-prediction.component.scss']
})
export class AiPredictionComponent implements AfterViewInit, OnDestroy {
  public aiService = inject(AiPredictionService);
  public sensorSim = inject(SensorSimulationService);
  public toastService = inject(ToastService);

  @ViewChild('predChartRef') predChartCanvas!: ElementRef<HTMLCanvasElement>;
  private chart: Chart | null = null;

  public algorithms: { id: ModelAlgorithm; name: string; tag: string }[] = [
    { id: 'gradient_boosting', name: 'Gradient Boosting Regression', tag: 'แนะนำสูงสุด (R² = 0.971)' },
    { id: 'random_forest', name: 'Random Forest Regression', tag: 'Ensemble Trees (R² = 0.952)' },
    { id: 'linear_regression', name: 'Linear Regression (OLS)', tag: 'Baseline Model (R² = 0.875)' }
  ];

  constructor() {
    effect(() => {
      this.sensorSim.history();
      this.aiService.selectedAlgorithm();
      this.aiService.selectedDataSource();
      if (this.chart) {
        this.updatePredictionChart();
      }
    });
  }

  ngAfterViewInit() {
    this.initPredictionChart();
  }

  ngOnDestroy() {
    this.chart?.destroy();
  }

  selectAlgorithm(algo: ModelAlgorithm) {
    this.aiService.selectedAlgorithm.set(algo);
    this.toastService.info('เปลี่ยนโมเดล AI', `เลือกใช้อัลกอริทึม ${algo.replace('_', ' ').toUpperCase()}`);
    this.updatePredictionChart();
  }

  selectDataSource(source: 'model_a_iot' | 'model_b_weather') {
    this.aiService.selectedDataSource.set(source);
    const label = source === 'model_a_iot' ? 'Model A (IoT Only)' : 'Model B (IoT + Weather API)';
    this.toastService.success('สลับชุดข้อมูลนำเข้า', `ใช้งาน ${label}`);
    this.updatePredictionChart();
  }

  get activeComparison() {
    const algo = this.aiService.selectedAlgorithm();
    return this.aiService.comparisons[algo];
  }

  get currentState() {
    return this.aiService.getPredictionState();
  }

  private initPredictionChart() {
    if (!this.predChartCanvas) return;
    const ctx = this.predChartCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    const state = this.currentState;
    const labels = [
      'ปัจจุบัน (0h)',
      ...state.forecast6Hours.map(s => `+${s.hourOffset}h (${s.timeLabel})`)
    ];

    const currentM = state.currentMoisture;
    const predData = [currentM, ...state.forecast6Hours.map(s => s.predictedMoisture)];
    const upperData = [currentM, ...state.forecast6Hours.map(s => s.confidenceUpper)];
    const lowerData = [currentM, ...state.forecast6Hours.map(s => s.confidenceLower)];

    this.chart = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'ค่าพยากรณ์ความชื้น AI (%)',
            data: predData,
            borderColor: '#7c3aed',
            backgroundColor: 'rgba(124, 58, 237, 0.15)',
            borderWidth: 3,
            tension: 0.35,
            fill: false,
            pointRadius: 5,
            pointBackgroundColor: '#7c3aed'
          },
          {
            label: 'ช่วงความเชื่อมั่นสูงสุด (95% CI Upper)',
            data: upperData,
            borderColor: 'rgba(124, 58, 237, 0.4)',
            borderDash: [4, 4],
            borderWidth: 1.5,
            fill: '+1',
            backgroundColor: 'rgba(124, 58, 237, 0.08)',
            pointRadius: 0
          },
          {
            label: 'ช่วงความเชื่อมั่นต่ำสุด (95% CI Lower)',
            data: lowerData,
            borderColor: 'rgba(124, 58, 237, 0.4)',
            borderDash: [4, 4],
            borderWidth: 1.5,
            fill: false,
            pointRadius: 0
          },
          {
            label: 'เกณฑ์วิกฤตความชื้นต่ำ (40%)',
            data: labels.map(() => 40),
            borderColor: '#dc2626',
            borderWidth: 1.5,
            borderDash: [3, 3],
            pointRadius: 0
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            labels: { color: '#334155', font: { family: 'Prompt', weight: 'bold' } }
          }
        },
        scales: {
          x: {
            grid: { color: 'rgba(0,0,0,0.05)' },
            ticks: { color: '#64748b' }
          },
          y: {
            min: 15,
            max: 85,
            grid: { color: 'rgba(0,0,0,0.05)' },
            ticks: {
              color: '#475569',
              callback: val => `${val}%`
            }
          }
        }
      }
    });
  }

  private updatePredictionChart() {
    if (!this.chart) return;
    const state = this.currentState;
    const labels = [
      'ปัจจุบัน (0h)',
      ...state.forecast6Hours.map(s => `+${s.hourOffset}h (${s.timeLabel})`)
    ];

    const currentM = state.currentMoisture;
    this.chart.data.labels = labels;
    this.chart.data.datasets[0].data = [currentM, ...state.forecast6Hours.map(s => s.predictedMoisture)];
    this.chart.data.datasets[1].data = [currentM, ...state.forecast6Hours.map(s => s.confidenceUpper)];
    this.chart.data.datasets[2].data = [currentM, ...state.forecast6Hours.map(s => s.confidenceLower)];
    this.chart.data.datasets[3].data = labels.map(() => 40);
    this.chart.update('none');
  }
}
