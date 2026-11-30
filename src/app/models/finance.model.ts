export type TransactionType = 'income' | 'expense';

export type IncomeCategory = 'palm_sale' | 'palm_frond' | 'subsidy' | 'other_income';

export type ExpenseCategory = 
  | 'fertilizer'    // ค่าปุ๋ย
  | 'fuel'          // ค่าน้ำมัน
  | 'labor'         // ค่าแรงงาน (แทงปาล์ม/ขนส่ง/ตัดหญ้า)
  | 'equipment'     // ค่าอุปกรณ์ / อะไหล่
  | 'maintenance'   // บำรุงรักษาระบบน้ำ
  | 'other_expense';// ค่าใช้จ่ายอื่น ๆ

export interface FinancialTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: IncomeCategory | ExpenseCategory;
  categoryNameTh: string;
  amount: number; // บาท
  plotId?: string;
  plotName?: string;
  description: string;
  referenceNumber?: string;
  paymentMethod: 'โอนเงิน' | 'เงินสด' | 'เช็ค';
  createdAt: string;
}

export interface FinanceSummary {
  totalIncome: number;
  totalExpense: number;
  netProfit: number;
  profitMarginPercent: number;
  expenseByCategory: { category: string; label: string; amount: number; percent: number }[];
}
