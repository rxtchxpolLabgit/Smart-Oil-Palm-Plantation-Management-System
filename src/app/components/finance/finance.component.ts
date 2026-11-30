import { Component, inject, signal, ViewChild, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Chart, registerables } from 'chart.js';
import { FinanceService } from '../../services/finance.service';
import { FarmService } from '../../services/farm.service';
import { FinancialTransaction, TransactionType } from '../../models/finance.model';
import { ToastService } from '../../services/toast.service';

Chart.register(...registerables);

@Component({
  selector: 'app-finance',
  standalone: true,
  imports: [CommonModule, FormsModule, DecimalPipe],
  templateUrl: './finance.component.html',
  styleUrls: ['./finance.component.scss']
})
export class FinanceComponent implements AfterViewInit, OnDestroy {
  public finService = inject(FinanceService);
  public farmService = inject(FarmService);
  public toastService = inject(ToastService);

  @ViewChild('financeBarChartRef') barCanvas!: ElementRef<HTMLCanvasElement>;
  private chart: Chart | null = null;

  public showModal = signal(false);
  public editingTx: FinancialTransaction | null = null;
  public filterType = signal<'all' | 'income' | 'expense'>('all');

  public txForm: {
    date: string;
    type: TransactionType;
    category: any;
    categoryNameTh: string;
    amount: number;
    plotId: string;
    description: string;
    referenceNumber: string;
    paymentMethod: 'โอนเงิน' | 'เงินสด' | 'เช็ค';
  } = {
    date: new Date().toISOString().substring(0, 10),
    type: 'expense',
    category: 'fertilizer',
    categoryNameTh: 'ค่าปุ๋ย',
    amount: 5000,
    plotId: 'plot-001',
    description: '',
    referenceNumber: '',
    paymentMethod: 'โอนเงิน'
  };

  ngAfterViewInit() {
    this.initChart();
  }

  ngOnDestroy() {
    this.chart?.destroy();
  }

  get filteredTransactions(): FinancialTransaction[] {
    const list = this.finService.transactions();
    const filter = this.filterType();
    if (filter === 'all') return list;
    return list.filter(t => t.type === filter);
  }

  openAddModal(defaultType: TransactionType = 'income') {
    this.editingTx = null;
    this.txForm = {
      date: new Date().toISOString().substring(0, 10),
      type: defaultType,
      category: defaultType === 'income' ? 'palm_sale' : 'fertilizer',
      categoryNameTh: defaultType === 'income' ? 'รายได้ขายปาล์ม' : 'ค่าปุ๋ย',
      amount: defaultType === 'income' ? 25000 : 8500,
      plotId: this.farmService.plots()[0]?.id || 'plot-001',
      description: defaultType === 'income' ? 'ขายผลผลิตปาล์มน้ำมัน' : 'ซื้อปุ๋ยบำรุงแปลง',
      referenceNumber: `INV-${Date.now().toString().substring(6)}`,
      paymentMethod: 'โอนเงิน'
    };
    this.showModal.set(true);
  }

  openEditModal(tx: FinancialTransaction) {
    this.editingTx = tx;
    this.txForm = {
      date: tx.date,
      type: tx.type,
      category: tx.category,
      categoryNameTh: tx.categoryNameTh,
      amount: tx.amount,
      plotId: tx.plotId || '',
      description: tx.description,
      referenceNumber: tx.referenceNumber || '',
      paymentMethod: tx.paymentMethod
    };
    this.showModal.set(true);
  }

  closeModal() {
    this.showModal.set(false);
    this.editingTx = null;
  }

  onTypeChanged() {
    if (this.txForm.type === 'income') {
      this.txForm.category = 'palm_sale';
      this.txForm.categoryNameTh = 'รายได้จากการขายปาล์ม';
    } else {
      this.txForm.category = 'fertilizer';
      this.txForm.categoryNameTh = 'ค่าปุ๋ย';
    }
  }

  saveTransaction() {
    if (!this.txForm.amount || this.txForm.amount <= 0) {
      this.toastService.warning('ข้อมูลไม่ถูกต้อง', 'กรุณาระบุจำนวนเงิน');
      return;
    }

    const plot = this.farmService.plots().find(p => p.id === this.txForm.plotId);
    const plotName = plot ? plot.name : undefined;

    const catLabels: Record<string, string> = {
      palm_sale: 'รายได้จากการขายปาล์ม',
      other_income: 'รายได้อื่น ๆ',
      fertilizer: 'ค่าปุ๋ย',
      fuel: 'ค่าน้ำมัน',
      labor: 'ค่าแรงงาน',
      equipment: 'ค่าอุปกรณ์',
      other_expense: 'ค่าใช้จ่ายอื่น ๆ'
    };

    const categoryNameTh = catLabels[this.txForm.category] || this.txForm.category;

    if (this.editingTx) {
      this.finService.updateTransaction(this.editingTx.id, {
        date: this.txForm.date,
        type: this.txForm.type,
        category: this.txForm.category,
        categoryNameTh,
        amount: this.txForm.amount,
        plotId: this.txForm.plotId,
        plotName,
        description: this.txForm.description,
        referenceNumber: this.txForm.referenceNumber,
        paymentMethod: this.txForm.paymentMethod
      });
    } else {
      this.finService.addTransaction({
        date: this.txForm.date,
        type: this.txForm.type,
        category: this.txForm.category,
        categoryNameTh,
        amount: this.txForm.amount,
        plotId: this.txForm.plotId,
        plotName,
        description: this.txForm.description,
        referenceNumber: this.txForm.referenceNumber,
        paymentMethod: this.txForm.paymentMethod
      });
    }

    this.closeModal();
    this.updateChart();
  }

  deleteTransaction(id: string) {
    if (confirm('คุณต้องการลบรายการธุรกรรมนี้ใช่หรือไม่?')) {
      this.finService.deleteTransaction(id);
      this.updateChart();
    }
  }

  private initChart() {
    this.chart?.destroy();
    if (!this.barCanvas) return;
    const ctx = this.barCanvas.nativeElement.getContext('2d');
    if (!ctx) return;

    const months = this.finService.getMonthlyFinancials();
    const labels = months.map(m => m.label);

    this.chart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'รายรับ (Income)',
            data: months.map(m => m.income),
            backgroundColor: 'rgba(0, 255, 135, 0.75)',
            borderRadius: 4
          },
          {
            label: 'รายจ่าย (Expense)',
            data: months.map(m => m.expense),
            backgroundColor: 'rgba(239, 68, 68, 0.75)',
            borderRadius: 4
          },
          {
            type: 'line',
            label: 'กำไรสุทธิ (Net Profit)',
            data: months.map(m => m.netProfit),
            borderColor: '#fbbf24',
            backgroundColor: '#fbbf24',
            borderWidth: 2.5,
            tension: 0.3,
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
          y: {
            grid: { color: 'rgba(255,255,255,0.04)' },
            ticks: {
              color: '#94a3b8',
              callback: v => `฿${Number(v).toLocaleString()}`
            }
          }
        }
      }
    });
  }

  private updateChart() {
    if (!this.chart) {
      this.initChart();
      return;
    }
    const months = this.finService.getMonthlyFinancials();
    this.chart.data.labels = months.map(m => m.label);
    this.chart.data.datasets[0].data = months.map(m => m.income);
    this.chart.data.datasets[1].data = months.map(m => m.expense);
    this.chart.data.datasets[2].data = months.map(m => m.netProfit);
    this.chart.update('none');
  }
}
