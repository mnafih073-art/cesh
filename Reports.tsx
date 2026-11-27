import React, { useMemo, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useAuth } from '../hooks/useAuth';
import { useFinanceData } from '../contexts/FinanceDataContext';
import {
  buildCategoryBreakdown,
  buildDailySpendingData,
  buildMonthlyComparisonData,
  calculateFinancialSummary,
  formatCurrency,
} from '../lib/calculations';
import { CHART_COLORS, MONTH_NAMES } from '../lib/constants';
import { exportFinancialReportToExcel } from '../lib/export';
import { EmptyState } from '../components/common/EmptyState';

export const Reports: React.FC = () => {
  const { profile } = useAuth();
  const { transactions } = useFinanceData();
  const currency = profile?.currency || 'INR';

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());

  const yearOptions = useMemo(() => {
    const years = new Set<number>([now.getFullYear(), now.getFullYear() - 1]);
    transactions.forEach((t) => {
      const y = Number(t.date.slice(0, 4));
      if (y) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [transactions]);

  const monthSummary = useMemo(
    () => calculateFinancialSummary(transactions, selectedMonth, selectedYear),
    [transactions, selectedMonth, selectedYear]
  );

  const annualMonthlyData = useMemo(
    () => buildMonthlyComparisonData(transactions, selectedYear),
    [transactions, selectedYear]
  );

  const dailyData = useMemo(
    () => buildDailySpendingData(transactions, selectedMonth, selectedYear),
    [transactions, selectedMonth, selectedYear]
  );

  const monthExpenseCategories = useMemo(() => {
    const prefix = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;
    return buildCategoryBreakdown(
      transactions.filter((t) => t.date.startsWith(prefix)),
      'expense'
    );
  }, [transactions, selectedMonth, selectedYear]);

  const annualTotals = useMemo(() => {
    return annualMonthlyData.reduce(
      (acc, m) => ({
        income: acc.income + m.income,
        expenses: acc.expenses + m.expenses,
        savings: acc.savings + m.savings,
      }),
      { income: 0, expenses: 0, savings: 0 }
    );
  }, [annualMonthlyData]);

  const savingsRate =
    monthSummary.monthlyIncome > 0
      ? Math.round((monthSummary.netSavings / monthSummary.monthlyIncome) * 1000) / 10
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
            Reports & Analytics
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Detailed income, expense, savings, and category breakdowns
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="input-field w-auto py-2"
          >
            {MONTH_NAMES.map((name, idx) => (
              <option key={name} value={idx + 1}>
                {name}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="input-field w-auto py-2"
          >
            {yearOptions.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => exportFinancialReportToExcel(transactions, selectedYear, currency)}
            disabled={transactions.length === 0}
            className="btn-primary py-2"
          >
            <Download className="h-4 w-4" />
            Export Report (.xlsx)
          </button>
        </div>
      </div>

      {transactions.length === 0 ? (
        <EmptyState
          icon={BarChart3}
          title="No financial data to analyze"
          description="Add transactions to generate monthly, annual, and category-wise financial reports."
        />
      ) : (
        <>
          {/* Monthly & Annual Summary Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {MONTH_NAMES[selectedMonth - 1]} Income
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-emerald-600">
                {formatCurrency(monthSummary.monthlyIncome, currency)}
              </p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {MONTH_NAMES[selectedMonth - 1]} Expenses
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-rose-600">
                {formatCurrency(monthSummary.monthlyExpenses, currency)}
              </p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {MONTH_NAMES[selectedMonth - 1]} Savings ({savingsRate}%)
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-navy-900 dark:text-white">
                {formatCurrency(monthSummary.netSavings, currency)}
              </p>
            </div>
            <div className="card p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {selectedYear} Annual Net
              </p>
              <p className="mt-2 text-2xl font-bold tabular-nums text-electric-600">
                {formatCurrency(annualTotals.savings, currency)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                In {formatCurrency(annualTotals.income, currency)} · Out{' '}
                {formatCurrency(annualTotals.expenses, currency)}
              </p>
            </div>
          </div>

          {/* Annual Monthly Comparison + Savings Trend */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="card p-5">
              <h2 className="text-base font-semibold text-navy-900 dark:text-white">
                Annual Income vs Expenses ({selectedYear})
              </h2>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={annualMonthlyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#94A3B8" />
                    <YAxis tick={{ fontSize: 12 }} stroke="#94A3B8" />
                    <Tooltip formatter={(val: number) => formatCurrency(val, currency)} />
                    <Bar dataKey="income" name="Income" fill="#10B981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="expenses" name="Expenses" fill="#EF4444" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card p-5">
              <h2 className="text-base font-semibold text-navy-900 dark:text-white">
                Daily Spending Overview ({MONTH_NAMES[selectedMonth - 1]} {selectedYear})
              </h2>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="#94A3B8" />
                    <YAxis tick={{ fontSize: 11 }} stroke="#94A3B8" />
                    <Tooltip formatter={(val: number) => formatCurrency(val, currency)} />
                    <Line
                      type="monotone"
                      dataKey="expenses"
                      name="Daily Expense"
                      stroke="#2563EB"
                      strokeWidth={2}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Category-wise Expense Analysis */}
          <div className="card p-5">
            <h2 className="text-base font-semibold text-navy-900 dark:text-white">
              Category-Wise Expense Analysis ({MONTH_NAMES[selectedMonth - 1]} {selectedYear})
            </h2>
            {monthExpenseCategories.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No expenses recorded in {MONTH_NAMES[selectedMonth - 1]} {selectedYear}.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 items-center gap-6 lg:grid-cols-2">
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={monthExpenseCategories}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={95}
                      >
                        {monthExpenseCategories.map((_, idx) => (
                          <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: number) => formatCurrency(val, currency)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-navy-800">
                      <tr>
                        <th className="py-2">Category</th>
                        <th className="py-2 text-right">Count</th>
                        <th className="py-2 text-right">Share</th>
                        <th className="py-2 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                      {monthExpenseCategories.map((cat, idx) => (
                        <tr key={cat.name}>
                          <td className="flex items-center gap-2 py-2.5 font-medium">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                            />
                            {cat.name}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-slate-500">
                            {cat.count}
                          </td>
                          <td className="py-2.5 text-right tabular-nums text-slate-500">
                            {cat.percentage}%
                          </td>
                          <td className="py-2.5 text-right font-semibold tabular-nums">
                            {formatCurrency(cat.value, currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
