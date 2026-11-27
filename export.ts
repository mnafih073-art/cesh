import * as XLSX from 'xlsx';
import {
  Budget,
  Category,
  CeshBackupPayload,
  CurrencyCode,
  PaymentMethod,
  SavingsGoal,
  Transaction,
  UserProfile,
} from '../types';
import {
  buildCategoryBreakdown,
  buildMonthlyComparisonData,
  formatCurrency,
  sumAmounts,
} from './calculations';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTransactionsToCsv(
  transactions: Transaction[],
  currency: CurrencyCode
): void {
  const headers = [
    'Transaction ID',
    'Date',
    'Title',
    'Type',
    'Category',
    'Payment Method',
    `Amount (${currency})`,
    'Description',
  ];

  const rows = transactions.map((tx) => [
    tx.id,
    tx.date,
    tx.title,
    tx.type,
    tx.categoryName,
    tx.paymentMethod,
    tx.amount.toFixed(2),
    tx.description || '',
  ]);

  const csvContent = [headers, ...rows]
    .map((row) => row.map(escapeCsvCell).join(','))
    .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `cesh-transactions-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function exportTransactionsToExcel(
  transactions: Transaction[],
  currency: CurrencyCode
): void {
  const rows = transactions.map((tx) => ({
    'Transaction ID': tx.id,
    Date: tx.date,
    Title: tx.title,
    Type: tx.type.toUpperCase(),
    Category: tx.categoryName,
    'Payment Method': tx.paymentMethod,
    [`Amount (${currency})`]: tx.amount,
    Description: tx.description || '',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Transactions');
  XLSX.writeFile(workbook, `cesh-transactions-${new Date().toISOString().slice(0, 10)}.xlsx`);
}

export function exportFinancialReportToExcel(
  transactions: Transaction[],
  year: number,
  currency: CurrencyCode
): void {
  const monthly = buildMonthlyComparisonData(transactions, year).map((m) => ({
    Month: m.month,
    [`Income (${currency})`]: m.income,
    [`Expenses (${currency})`]: m.expenses,
    [`Net Savings (${currency})`]: m.savings,
  }));

  const yearTx = transactions.filter((t) => t.date.startsWith(String(year)));
  const expenseCategories = buildCategoryBreakdown(yearTx, 'expense').map((c) => ({
    Category: c.name,
    [`Total (${currency})`]: c.value,
    'Share (%)': c.percentage,
    Transactions: c.count,
  }));

  const totalIncome = sumAmounts(
    yearTx.filter((t) => t.type === 'income').map((t) => t.amount)
  );
  const totalExpenses = sumAmounts(
    yearTx.filter((t) => t.type === 'expense').map((t) => t.amount)
  );

  const summarySheet = XLSX.utils.json_to_sheet([
    { Metric: 'Report Year', Value: year },
    { Metric: 'Total Income', Value: formatCurrency(totalIncome, currency) },
    { Metric: 'Total Expenses', Value: formatCurrency(totalExpenses, currency) },
    { Metric: 'Net Savings', Value: formatCurrency(totalIncome - totalExpenses, currency) },
    { Metric: 'Transaction Count', Value: yearTx.length },
  ]);

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Summary');
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(monthly),
    'Monthly Comparison'
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(expenseCategories),
    'Expense Categories'
  );

  XLSX.writeFile(workbook, `cesh-financial-report-${year}.xlsx`);
}

export function downloadJsonBackup(params: {
  profile: UserProfile;
  categories: Category[];
  paymentMethods: PaymentMethod[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
}): void {
  const payload: CeshBackupPayload = {
    version: '1.0.0',
    exportedAt: new Date().toISOString(),
    ownerUid: params.profile.uid,
    profile: {
      fullName: params.profile.fullName,
      currency: params.profile.currency,
      theme: params.profile.theme,
      dateFormat: params.profile.dateFormat,
    },
    categories: params.categories,
    paymentMethods: params.paymentMethods,
    transactions: params.transactions,
    budgets: params.budgets,
    savingsGoals: params.savingsGoals,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  triggerDownload(blob, `cesh-backup-${new Date().toISOString().slice(0, 10)}.json`);
}
