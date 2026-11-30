import { Component, inject, signal, ViewChild, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Chart, registerables } from 'chart.js';
import { ProductionService } from '../../services/production.service';
import { FarmService } from '../../services/farm.service';
import { HarvestRecord } from '../../models/production.model';
import { ToastService } from '../../services/toast.service';

Chart.register(...registerables);

@Component({
  selector: 'app-production',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe],
  templateUrl: './production.component.html',
  styleUrls: ['./production.component.scss']
})
export class ProductionComponent implements AfterViewInit, OnDestroy {
  public prodService = inject(ProductionService);
  public farmService = inject(FarmService);
  public toastService = inject(ToastService);

  @ViewChild('monthlyChartRef') monthlyCanvas!: ElementRef<HTMLCanvasElement>;
  private chart: Chart | null = null;

  public showModal = signal(false);
  public editingHarvest: HarvestRecord | null = null;

  public harvestForm: {
    date: string;
    plotId: string;
    weightKg: number;
    pricePerKg: number;
    buyerName: string;
    oilPercentage: number;
    qualityGrade: 'A' | 'B' | 'C';
    notes: string;
  } = {
    date: new Date().toISOString().substring(0, 10),
    plotId: 'plot-001',
    weightKg: 5000,
    pricePerKg: 7.20,
    buyerName: 'โรงงานสกัดปาล์มน้ำมัน พุนพิน ไบโอ',
    oilPercentage: 20.0,
    qualityGrade: 'A',
    notes: ''
  };

  ngAfterViewInit() {
    this.initMonthlyChart();
  }

  ngOnDestroy() {
    this.chart?.destroy();
  }

  get calculatedTotal(): number {
    return Number((this.harvestForm.weightKg * this.harvestForm.pricePerKg).toFixed(2));
  }

  openAddModal() {
    this.editingHarvest = null;
    this.harvestForm = {
      date: new Date().toISOString().substring(0, 10),
      plotId: this.farmService.plots()[0]?.id || 'plot-001',
      weightKg: 5000,
      pricePerKg: 7.20,
      buyerName: 'บริษัท สหอุตสาหกรรมน้ำมันปาล์ม จำกัด (มหาชน)',
      oilPercentage: 20.5,
      qualityGrade: 'A',
      notes: ''
    };
    this.showModal.set(true);
  }

  openEditModal(record: HarvestRecord) {
    this.editingHarvest = record;
    this.harvestForm = {
      date: record.date,
      plotId: record.plotId,
      weightKg: record.weightKg,
      pricePerKg: record.pricePerKg,
      buyerName: record.buyerName,
      oilPercentage: record.oilPercentage || 20.0,
      qualityGrade: record.qualityGrade,
      notes: record.notes || ''
    };
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.editingHarvest = null;
  }

  saveHarvest() {
    if (!this.harvestForm.weightKg || this.harvestForm.weightKg <= 0) {
      this.toastService.warning('ข้อมูลไม่ถูกต้อง', 'กรุณาระบุน้ำหนักผลผลิต');
      return;
    }

    const plot = this.farmService.plots().find(p => p.id === this.harvestForm.plotId);
    const plotName = plot ? plot.name : 'แปลงปลูก';

    if (this.editingHarvest) {
      this.prodService.updateHarvest(this.editingHarvest.id, {
        date: this.harvestForm.date,
        plotId: this.harvestForm.plotId,
        plotName,
        weightKg: this.harvestForm.weightKg,
        pricePerKg: this.harvestForm.pricePerKg,
        buyerName: this.harvestForm.buyerName,
        oilPercentage: this.harvestForm.oilPercentage,
        qualityGrade: this.harvestForm.qualityGrade,
        notes: this.harvestForm.notes
      });
    } else {
      this.prodService.addHarvest({
        date: this.harvestForm.date,
        plotId: this.harvestForm.plotId,
        plotName,
        weightKg: this.harvestForm.weightKg,
        pricePerKg: this.harvestForm.pricePerKg,
        buyerName: this.harvestForm.buyerName,
        oilPercentage: this.harvestForm.oilPercentage,
        qualityGrade: this.harvestForm.qualityGrade,
        notes: this.harvestForm.notes
      });
    }

    this.closeModal();
    this.updateMonthlyChart();
  }

  deleteHarvest(id: string) {
    if (confirm('คุณต้องการลบข้อมูลผลผลิตรายการนี้ใช่หรือไม่?')) {
      this.prodService.deleteHarvest(id);
      this.updateMonthlyChart();
    }
  }

  private initMonthlyChart() {
    this.chart?.destroy();
    if (!this.monthlyCanvas) return;
    const ctx = this.monthlyCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    const data = this.prodService.getMonthlySummaries();
    const labels = data.map(d => d.month);

    this.chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'ผลผลิตทะลายปาล์ม (กก.)',
            data: data.map(d => d.totalWeightKg),
            backgroundColor: 'rgba(0, 255, 135, 0.65)',
            borderColor: '#00ff87',
            borderWidth: 1.5,
            borderRadius: 6,
            yAxisID: 'yKg'
          },
          {
            type: 'line',
            label: 'ราคาเฉลี่ย (บาท/กก.)',
            data: data.map(d => d.avgPricePerKg),
            borderColor: '#fbbf24',
            backgroundColor: '#fbbf24',
            borderWidth: 2.5,
            tension: 0.3,
            yAxisID: 'yPrice',
            pointRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#94a3b8', font: { family: 'Prompt' } } }
        },
        scales: {
          x: {
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: { color: '#94a3b8' }
          },
          yKg: {
            position: 'left',
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: {
              color: '#00ff87',
              callback: v => `${Number(v).toLocaleString()} กก.`
            }
          },
          yPrice: {
            position: 'right',
            min: 5,
            max: 10,
            grid: { drawOnChartArea: false },
            ticks: {
              color: '#fbbf24',
              callback: v => `฿${v}`
            }
          }
        }
      }
    });
  }

  private updateMonthlyChart() {
    if (!this.chart) {
      this.initMonthlyChart();
      return;
    }
    const data = this.prodService.getMonthlySummaries();
    this.chart.data.labels = data.map(d => d.month);
    this.chart.data.datasets[0].data = data.map(d => d.totalWeightKg);
    this.chart.data.datasets[1].data = data.map(d => d.avgPricePerKg);
    this.chart.update('none');
  }
}
