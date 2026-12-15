export type ReportPaymentMethod = 'cash' | 'non_cash';
export type ReportTransactionStatus = 'completed' | 'voided';
export type ReportUnit = 'pcs' | 'meter';

export interface DailyReportSummary {
  transactionCount: number;
  voidedCount: number;
  total: number;
  cashTotal: number;
  nonCashTotal: number;
}

export interface DailyReportItem {
  productName: string;
  unit: ReportUnit;
  qtyMilli: number;
  unitPrice: number;
  subtotal: number;
}

export interface DailyReportTransaction {
  id: string;
  trxNo: number;
  time: string;
  cashierName: string;
  paymentMethod: ReportPaymentMethod;
  status: ReportTransactionStatus;
  total: number;
  amountReceived: number | null;
  changeAmount: number | null;
  voidReason: string | null;
  items: DailyReportItem[];
}

export interface DailyReportProductRecap {
  productId: string;
  productName: string;
  unit: ReportUnit;
  qtyTotalMilli: number;
  revenue: number;
}

export interface DailyReport {
  date: string;
  summary: DailyReportSummary;
  transactions: DailyReportTransaction[];
  productRecap: DailyReportProductRecap[];
}
