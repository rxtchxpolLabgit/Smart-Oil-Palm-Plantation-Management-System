import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { FinancialTransaction, FinanceSummary, IncomeCategory, ExpenseCategory } from '../models/finance.model';
import { ToastService } from './toast.service';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class FinanceService {
  private transactionsSignal = signal<FinancialTransaction[]>([]);
  public readonly transactions = this.transactionsSignal.asReadonly();

  public readonly summary = computed<FinanceSummary>(() => {
    const list = this.transactionsSignal();
    let income = 0;
    let expense = 0;
    const catMap = new Map<string, number>();

    const expenseCategoryLabels: Record<string, string> = {
      fertilizer: 'ค่าปุ๋ยเคมี & อินทรีย์',
      fuel: 'ค่าน้ำมันเชื้อเพลิง (รถแทรกเตอร์/ปั๊มน้ำ)',
      labor: 'ค่าแรงงานตัดปาล์ม/ดูแลสวน',
      equipment: 'ค่าอุปกรณ์และเครื่องจักร',
      maintenance: 'บำรุงรักษาระบบน้ำและท่อ',
      other_expense: 'ค่าใช้จ่ายเบ็ดเตล็ด'
    };

    list.forEach(item => {
      if (item.type === 'income') {
        income += item.amount;
      } else {
        expense += item.amount;
        const cur = catMap.get(item.category) || 0;
        catMap.set(item.category, cur + item.amount);
      }
    });

    const netProfit = income - expense;
    const profitMarginPercent = income > 0 ? Number(((netProfit / income) * 100).toFixed(1)) : 0;

    const expenseByCategory = Array.from(catMap.entries()).map(([cat, amt]) => ({
      category: cat,
      label: expenseCategoryLabels[cat] || cat,
      amount: amt,
      percent: expense > 0 ? Number(((amt / expense) * 100).toFixed(1)) : 0
    })).sort((a, b) => b.amount - a.amount);

    return {
      totalIncome: income,
      totalExpense: expense,
      netProfit,
      profitMarginPercent,
      expenseByCategory
    };
  });

  private authService = inject(AuthService);

  constructor(private toastService: ToastService) {
    effect(() => {
      const user = this.authService.currentUser();
      this.loadInitialTransactions(user?.id ?? 'guest');
    });
  }

  private getStorageKey(userId?: string): string {
    const uid = userId ?? this.authService.currentUser()?.id ?? 'guest';
    return `smart_palm_finances_${uid}`;
  }

  private loadInitialTransactions(userId: string) {
    const saved = localStorage.getItem(this.getStorageKey(userId));
    if (saved) {
      try {
        this.transactionsSignal.set(JSON.parse(saved));
        return;
      } catch (e) {
        console.error('Error loading finances', e);
      }
    }

    if (userId !== 'usr-admin-01') {
      this.transactionsSignal.set([]);
      return;
    }

    // Default Seed Transactions
    const initialTransactions: FinancialTransaction[] = [
      {
        id: 'fin-001',
        date: '2026-11-25',
        type: 'income',
        category: 'palm_sale',
        categoryNameTh: 'รายได้จากการขายผลผลิตปาล์ม',
        amount: 30600,
        plotId: 'plot-003',
        plotName: 'แปลงห้วยยอดอัจฉริยะ (โซน C)',
        description: 'ขายทะลายปาล์ม 4,250 กก. @ 7.20 บาท',
        referenceNumber: 'INV-202611-003',
        paymentMethod: 'โอนเงิน',
        createdAt: '2026-11-25T15:00:00'
      },
      {
        id: 'fin-002',
        date: '2026-11-22',
        type: 'income',
        category: 'palm_sale',
        categoryNameTh: 'รายได้จากการขายผลผลิตปาล์ม',
        amount: 61490,
        plotId: 'plot-002',
        plotName: 'แปลงวังวิเศษ (โซน B)',
        description: 'ขายทะลายปาล์ม 8,600 กก. @ 7.15 บาท',
        referenceNumber: 'INV-202611-002',
        paymentMethod: 'โอนเงิน',
        createdAt: '2026-11-22T16:30:00'
      },
      {
        id: 'fin-003',
        date: '2026-11-20',
        type: 'expense',
        category: 'fertilizer',
        categoryNameTh: 'ค่าปุ๋ย',
        amount: 28500,
        plotId: 'plot-001',
        plotName: 'แปลงสุวรรณปาล์ม (โซน A)',
        description: 'ซื้อแม่ปุ๋ยโพแทสเซียมคลอไรด์ 0-0-60 จำนวน 20 กระสอบ',
        referenceNumber: 'REC-FERT-904',
        paymentMethod: 'โอนเงิน',
        createdAt: '2026-11-20T10:15:00'
      },
      {
        id: 'fin-004',
        date: '2026-11-18',
        type: 'income',
        category: 'palm_sale',
        categoryNameTh: 'รายได้จากการขายผลผลิตปาล์ม',
        amount: 44225,
        plotId: 'plot-001',
        plotName: 'แปลงสุวรรณปาล์ม (โซน A)',
        description: 'ขายทะลายปาล์ม 6,100 กก. @ 7.25 บาท',
        referenceNumber: 'INV-202611-001',
        paymentMethod: 'โอนเงิน',
        createdAt: '2026-11-18T16:00:00'
      },
      {
        id: 'fin-005',
        date: '2026-11-15',
        type: 'expense',
        category: 'labor',
        categoryNameTh: 'ค่าแรงงาน',
        amount: 14500,
        plotId: 'plot-002',
        plotName: 'แปลงวังวิเศษ (โซน B)',
        description: 'ค่าจ้างคนงานตัดปาล์มและขนส่งขึ้นรถบรรทุก 2 วัน',
        referenceNumber: 'WAGE-202611-01',
        paymentMethod: 'เงินสด',
        createdAt: '2026-11-15T17:00:00'
      },
      {
        id: 'fin-006',
        date: '2026-11-12',
        type: 'expense',
        category: 'fuel',
        categoryNameTh: 'ค่าน้ำมัน',
        amount: 5400,
        description: 'น้ำมันดีเซลสำหรับรถแทรกเตอร์และเครื่องยนต์ปั๊มน้ำสวน',
        referenceNumber: 'GAS-00918',
        paymentMethod: 'โอนเงิน',
        createdAt: '2026-11-12T09:30:00'
      },
      {
        id: 'fin-007',
        date: '2026-11-08',
        type: 'expense',
        category: 'equipment',
        categoryNameTh: 'ค่าอุปกรณ์',
        amount: 6800,
        plotId: 'plot-001',
        plotName: 'แปลงสุวรรณปาล์ม (โซน A)',
        description: 'อะไหล่หัวสปริงเกอร์ ท่อ PE และเซนเซอร์วัดความชื้นสำรอง',
        referenceNumber: 'PO-HARDWARE-31',
        paymentMethod: 'โอนเงิน',
        createdAt: '2026-11-08T11:20:00'
      }
    ];

    this.transactionsSignal.set(initialTransactions);
    this.saveToStorage();
  }

  public addTransaction(tx: Omit<FinancialTransaction, 'id' | 'createdAt'>): FinancialTransaction {
    const newTx: FinancialTransaction = {
      ...tx,
      id: 'fin-' + Date.now(),
      createdAt: new Date().toISOString()
    };

    this.transactionsSignal.update(list => [newTx, ...list]);
    this.saveToStorage();
    const typeLabel = newTx.type === 'income' ? 'รายรับ' : 'รายจ่าย';
    this.toastService.success(`บันทึก${typeLabel}สำเร็จ`, `${newTx.description} จำนวน ฿${newTx.amount.toLocaleString()} เรียบร้อยแล้ว`);
    return newTx;
  }

  public updateTransaction(id: string, updates: Partial<FinancialTransaction>) {
    this.transactionsSignal.update(list =>
      list.map(t => t.id === id ? { ...t, ...updates } : t)
    );
    this.saveToStorage();
    this.toastService.success('อัปเดตสำเร็จ', 'แก้ไขรายการบันทึกการเงินเรียบร้อยแล้ว');
  }

  public deleteTransaction(id: string) {
    this.transactionsSignal.update(list => list.filter(t => t.id !== id));
    this.saveToStorage();
    this.toastService.info('ลบรายการแล้ว', 'ลบรายการบันทึกการเงินเรียบร้อยแล้ว');
  }

  // Monthly summary for finance chart
  public getMonthlyFinancials() {
    const months = [
      { key: '2026-06', label: 'มิ.ย.', income: 92300, expense: 48000 },
      { key: '2026-07', label: 'ก.ค.', income: 104280, expense: 52400 },
      { key: '2026-08', label: 'ส.ค.', income: 114570, expense: 49800 },
      { key: '2026-09', label: 'ก.ย.', income: 111520, expense: 58000 },
      { key: '2026-10', label: 'ต.ค.', income: 98600, expense: 51200 },
      { key: '2026-11', label: 'พ.ย.', income: 0, expense: 0 }
    ];

    const currentNov = this.summary();
    const novMonth = months.find(m => m.key === '2026-11');
    if (novMonth) {
      novMonth.income = currentNov.totalIncome;
      novMonth.expense = currentNov.totalExpense;
    }

    return months.map(m => ({
      ...m,
      netProfit: m.income - m.expense
    }));
  }

  private saveToStorage() {
    try {
      localStorage.setItem(this.getStorageKey(), JSON.stringify(this.transactionsSignal()));
    } catch (e) {
      console.error(e);
    }
  }
}
