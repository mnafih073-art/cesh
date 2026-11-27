import {
  Budget,
  BudgetProgress,
  CurrencyCode,
  DateFormatOption,
  Transaction,
} from '../types';
import { CURRENCY_CONFIG, MONTH_NAMES } from './constants';

/**
 * Convert currency amount to integer minor units (cents/paise)
 * to eliminate IEEE-754 floating-point drift in financial totals.
 */
export function toMinorUnits(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100);
}

export function fromMinorUnits(units: number): number {
  return Math.round(units) / 100;
}

export function sumAmounts(amounts: number[]): number {
  const totalUnits = amounts.reduce((acc, val) => acc + toMinorUnits(val), 0);
  return fromMinorUnits(totalUnits);
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const cfg = CURRENCY_CONFIG[currency] || CURRENCY_CONFIG.INR;
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(cfg.locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safe);
  } catch {
    return `${cfg.symbol}${safe.toFixed(2)}`;
  }
}

export function formatDate(dateStr: string, format: DateFormatOption = 'DD/MM/YYYY'): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [year, month, day] = dateStr.split('-');
  switch (format) {
    case 'MM/DD/YYYY':
      return `${month}/${day}/${year}`;
    case 'YYYY-MM-DD':
      return `${year}-${month}-${day}`;
    case 'DD/MM/YYYY':
    default:
      return `${day}/${month}/${year}`;
  }
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export interface FinancialSummary {
  totalBalance: number; // All-time income - all-time expenses
  totalIncome: number; // All-time income
  totalExpenses: number; // All-time expenses
  monthlyIncome: number; // Selected month income
  monthlyExpenses: number; // Selected month expenses
  netSavings: number; // Selected month income - selected month expenses
  allTimeNetSavings: number;
}

export function calculateFinancialSummary(
  transactions: Transaction[],
  month: number, // 1-12
  year: number
): FinancialSummary {
  let totalIncomeUnits = 0;
  let totalExpenseUnits = 0;
  let monthlyIncomeUnits = 0;
  let monthlyExpenseUnits = 0;

  const targetPrefix = `${year}-${String(month).padStart(2, '0')}`;

  for (const tx of transactions) {
    const units = toMinorUnits(tx.amount);
    const isTargetMonth = tx.date.startsWith(targetPrefix);

    if (tx.type === 'income') {
      totalIncomeUnits += units;
      if (isTargetMonth) monthlyIncomeUnits += units;
    } else {
      totalExpenseUnits += units;
      if (isTargetMonth) monthlyExpenseUnits += units;
    }
  }

  return {
    totalBalance: fromMinorUnits(totalIncomeUnits - totalExpenseUnits),
    totalIncome: fromMinorUnits(totalIncomeUnits),
    totalExpenses: fromMinorUnits(totalExpenseUnits),
    monthlyIncome: fromMinorUnits(monthlyIncomeUnits),
    monthlyExpenses: fromMinorUnits(monthlyExpenseUnits),
    netSavings: fromMinorUnits(monthlyIncomeUnits - monthlyExpenseUnits),
    allTimeNetSavings: fromMinorUnits(totalIncomeUnits - totalExpenseUnits),
  };
}

export function calculateBudgetProgress(
  budgets: Budget[],
  transactions: Transaction[],
  month: number,
  year: number
): BudgetProgress[] {
  const targetPrefix = `${year}-${String(month).padStart(2, '0')}`;
  const monthExpenses = transactions.filter(
    (tx) => tx.type === 'expense' && tx.date.startsWith(targetPrefix)
  );

  const monthBudgets = budgets.filter((b) => b.month === month && b.year === year);

  return monthBudgets.map((budget) => {
    const relevantExpenses =
      budget.categoryId === null
        ? monthExpenses
        : monthExpenses.filter((tx) => tx.categoryId === budget.categoryId);

    const spentUnits = relevantExpenses.reduce((acc, tx) => acc + toMinorUnits(tx.amount), 0);
    const limitUnits = toMinorUnits(budget.limit);
    const spent = fromMinorUnits(spentUnits);
    const remaining = fromMinorUnits(limitUnits - spentUnits);
    const percentage =
      limitUnits > 0 ? Math.round((spentUnits / limitUnits) * 1000) / 10 : 0;

    let status: 'healthy' | 'warning' | 'exceeded' = 'healthy';
    if (percentage > 100) {
      status = 'exceeded';
    } else if (percentage >= 80) {
      status = 'warning';
    }

    return {
      budget,
      spent,
      remaining,
      percentage,
      status,
    };
  });
}

export function buildMonthlyComparisonData(
  transactions: Transaction[],
  year: number
): { month: string; monthNum: number; income: number; expenses: number; savings: number }[] {
  return MONTH_NAMES.map((name, idx) => {
    const m = idx + 1;
    const prefix = `${year}-${String(m).padStart(2, '0')}`;
    let inc = 0;
    let exp = 0;

    for (const tx of transactions) {
      if (!tx.date.startsWith(prefix)) continue;
      if (tx.type === 'income') inc += toMinorUnits(tx.amount);
      else exp += toMinorUnits(tx.amount);
    }

    return {
      month: name.slice(0, 3),
      monthNum: m,
      income: fromMinorUnits(inc),
      expenses: fromMinorUnits(exp),
      savings: fromMinorUnits(inc - exp),
    };
  });
}

export function buildDailySpendingData(
  transactions: Transaction[],
  month: number,
  year: number
): { day: string; expenses: number; income: number }[] {
  const daysInMonth = new Date(year, month, 0).getDate();
  const prefix = `${year}-${String(month).padStart(2, '0')}`;

  const dayMap = new Map<number, { inc: number; exp: number }>();
  for (let d = 1; d <= daysInMonth; d++) {
    dayMap.set(d, { inc: 0, exp: 0 });
  }

  for (const tx of transactions) {
    if (!tx.date.startsWith(prefix)) continue;
    const day = Number(tx.date.slice(8, 10));
    const entry = dayMap.get(day);
    if (!entry) continue;
    if (tx.type === 'income') entry.inc += toMinorUnits(tx.amount);
    else entry.exp += toMinorUnits(tx.amount);
  }

  return Array.from(dayMap.entries()).map(([d, vals]) => ({
    day: String(d).padStart(2, '0'),
    expenses: fromMinorUnits(vals.exp),
    income: fromMinorUnits(vals.inc),
  }));
}

export function buildCategoryBreakdown(
  transactions: Transaction[],
  type: 'income' | 'expense' = 'expense'
): { name: string; value: number; percentage: number; count: number }[] {
  const filtered = transactions.filter((tx) => tx.type === type);
  const map = new Map<string, { units: number; count: number }>();
  let grandTotal = 0;

  for (const tx of filtered) {
    const units = toMinorUnits(tx.amount);
    grandTotal += units;
    const prev = map.get(tx.categoryName) || { units: 0, count: 0 };
    map.set(tx.categoryName, { units: prev.units + units, count: prev.count + 1 });
  }

  return Array.from(map.entries())
    .map(([name, data]) => ({
      name,
      value: fromMinorUnits(data.units),
      percentage: grandTotal > 0 ? Math.round((data.units / grandTotal) * 1000) / 10 : 0,
      count: data.count,
    }))
    .sort((a, b) => b.value - a.value);
}
