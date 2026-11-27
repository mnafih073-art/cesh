import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PiggyBank,
  Plus,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { useAuth } from '../hooks/useAuth';
import { useFinanceData } from '../contexts/FinanceDataContext';
import { useToast } from '../contexts/ToastContext';
import {
  buildCategoryBreakdown,
  buildDailySpendingData,
  buildMonthlyComparisonData,
  calculateBudgetProgress,
  calculateFinancialSummary,
  formatCurrency,
  formatDate,
} from '../lib/calculations';
import { CHART_COLORS, MONTH_NAMES } from '../lib/constants';
import { addTransaction } from '../lib/db';
import { TransactionInput } from '../types';
import { DashboardSkeleton } from '../components/common/SkeletonLoader';
import { EmptyState } from '../components/common/EmptyState';
import { TransactionModal } from '../components/transactions/TransactionModal';

export const Dashboard: React.FC = () => {
  const { user, profile } = useAuth();
  const {
    transactions,
    categories,
    budgets,
    paymentMethods,
    loading,
    refreshTransactions,
  } = useFinanceData();
  const { showToast } = useToast();

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState<number>(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [modalOpen, setModalOpen] = useState(false);

  const currency = profile?.currency || 'INR';
  const dateFormat = profile?.dateFormat || 'DD/MM/YYYY';

  const yearOptions = useMemo(() => {
    const years = new Set<number>([now.getFullYear(), now.getFullYear() - 1]);
    transactions.forEach((t) => {
      const y = Number(t.date.slice(0, 4));
      if (y) years.add(y);
    });
    return Array.from(years).sort((a, b) => b - a);
  }, [transactions]);

  const summary = useMemo(
    () => calculateFinancialSummary(transactions, selectedMonth, selectedYear),
    [transactions, selectedMonth, selectedYear]
  );

  const monthlyComparison = useMemo(
    () => buildMonthlyComparisonData(transactions, selectedYear),
    [transactions, selectedYear]
  );

  const dailySpending = useMemo(
    () => buildDailySpendingData(transactions, selectedMonth, selectedYear),
    [transactions, selectedMonth, selectedYear]
  );

  const monthTransactions = useMemo(() => {
    const prefix = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}`;
    return transactions.filter((t) => t.date.startsWith(prefix));
  }, [transactions, selectedMonth, selectedYear]);

  const categoryBreakdown = useMemo(
    () => buildCategoryBreakdown(monthTransactions, 'expense'),
    [monthTransactions]
  );

  const budgetProgress = useMemo(
    () => calculateBudgetProgress(budgets, transactions, selectedMonth, selectedYear),
    [budgets, transactions, selectedMonth, selectedYear]
  );

  const recentTransactions = useMemo(() => transactions.slice(0, 6), [transactions]);

  const handleAddTransaction = async (input: TransactionInput) => {
    if (!user) return;
    await addTransaction(user.id, input);
    await refreshTransactions();
    showToast('success', 'Transaction added.');
  };

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header & Month/Year Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
            Financial Overview
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Welcome back, {profile?.fullName?.split(' ')[0] || 'there'}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            aria-label="Select Month"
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
            aria-label="Select Year"
            className="input-field w-auto py-2"
          >
            {yearOptions.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="btn-primary py-2"
          >
            <Plus className="h-4 w-4" />
            Add Transaction
          </button>
        </div>
      </div>

      {/* Primary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Balance (All-Time)
            </span>
            <div className="rounded-lg bg-electric-50 p-2 text-electric-600 dark:bg-electric-950/60 dark:text-electric-400">
              <Wallet className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-navy-900 dark:text-white">
            {formatCurrency(summary.totalBalance, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            All-time income {formatCurrency(summary.totalIncome, currency)} · expenses{' '}
            {formatCurrency(summary.totalExpenses, currency)}
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {MONTH_NAMES[selectedMonth - 1].slice(0, 3)} Income
            </span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <TrendingUp className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatCurrency(summary.monthlyIncome, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Selected month earnings
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {MONTH_NAMES[selectedMonth - 1].slice(0, 3)} Expenses
            </span>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <TrendingDown className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
            {formatCurrency(summary.monthlyExpenses, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Selected month spending
          </p>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {MONTH_NAMES[selectedMonth - 1].slice(0, 3)} Net Savings
            </span>
            <div className="rounded-lg bg-slate-100 p-2 text-navy-900 dark:bg-navy-800 dark:text-slate-200">
              <PiggyBank className="h-4 w-4" />
            </div>
          </div>
          <p
            className={`mt-3 text-2xl font-bold tabular-nums ${
              summary.netSavings >= 0
                ? 'text-navy-900 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatCurrency(summary.netSavings, currency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Monthly income minus expenses
          </p>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Income vs Expenses Chart */}
        <div className="card p-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-navy-900 dark:text-white">
                Income vs Expenses ({selectedYear})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Monthly cashflow comparison
              </p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyComparison} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#94A3B8" />
                <YAxis tick={{ fontSize: 12 }} stroke="#94A3B8" />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value, currency)}
                  contentStyle={{
                    borderRadius: '0.75rem',
                    borderColor: '#E2E8F0',
                  }}
                />
                <Bar dataKey="income" name="Income" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#0F172A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Monthly Daily Spending Chart */}
        <div className="card p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-navy-900 dark:text-white">
              Daily Spending ({MONTH_NAMES[selectedMonth - 1]} {selectedYear})
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Day-by-day expense trend
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySpending} margin={{ top: 5, right: 5, left: -15, bottom: 0 }}>
                <defs>
                  <linearGradient id="spendGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563EB" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 11 }} stroke="#94A3B8" />
                <YAxis tick={{ fontSize: 11 }} stroke="#94A3B8" />
                <Tooltip formatter={(value: number) => formatCurrency(value, currency)} />
                <Area
                  type="monotone"
                  dataKey="expenses"
                  name="Expenses"
                  stroke="#2563EB"
                  strokeWidth={2}
                  fill="url(#spendGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Category Breakdown + Budget Progress + Recent Transactions */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Category-wise Expense Chart */}
        <div className="card p-5">
          <h2 className="text-base font-semibold text-navy-900 dark:text-white">
            Category Breakdown
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {MONTH_NAMES[selectedMonth - 1]} {selectedYear} expenses
          </p>

          {categoryBreakdown.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              No expenses recorded for this month.
            </div>
          ) : (
            <>
              <div className="mt-2 h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryBreakdown}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={75}
                      paddingAngle={2}
                    >
                      {categoryBreakdown.map((_, index) => (
                        <Cell
                          key={index}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value: number) => formatCurrency(value, currency)} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-3 space-y-2">
                {categoryBreakdown.slice(0, 5).map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      <span className="font-medium text-navy-900 dark:text-slate-200">
                        {item.name}
                      </span>
                    </div>
                    <span className="tabular-nums text-slate-600 dark:text-slate-400">
                      {formatCurrency(item.value, currency)} ({item.percentage}%)
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Budget Progress */}
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-navy-900 dark:text-white">
                Budget Progress
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {MONTH_NAMES[selectedMonth - 1]} {selectedYear}
              </p>
            </div>
            <Link
              to="/budgets"
              className="inline-flex items-center gap-1 text-xs font-medium text-electric-600 hover:text-electric-700"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {budgetProgress.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No budgets set for this month.
              </p>
              <Link to="/budgets" className="btn-secondary mt-3 text-xs">
                Set a budget
              </Link>
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              {budgetProgress.slice(0, 4).map((bp) => (
                <div key={bp.budget.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-navy-900 dark:text-slate-200">
                      {bp.budget.name}
                    </span>
                    <span className="tabular-nums text-slate-500 dark:text-slate-400">
                      {formatCurrency(bp.spent, currency)} /{' '}
                      {formatCurrency(bp.budget.limit, currency)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-navy-800">
                    <div
                      className={`h-full rounded-full transition-all ${
                        bp.status === 'exceeded'
                          ? 'bg-rose-600'
                          : bp.status === 'warning'
                          ? 'bg-amber-500'
                          : 'bg-electric-600'
                      }`}
                      style={{ width: `${Math.min(bp.percentage, 100)}%` }}
                    />
                  </div>
                  {bp.status !== 'healthy' && (
                    <p
                      className={`flex items-center gap-1 text-[11px] font-medium ${
                        bp.status === 'exceeded' ? 'text-rose-600' : 'text-amber-600'
                      }`}
                    >
                      <AlertTriangle className="h-3 w-3" />
                      {bp.status === 'exceeded'
                        ? `Exceeded (${bp.percentage}%)`
                        : `Approaching limit (${bp.percentage}%)`}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Transactions */}
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-navy-900 dark:text-white">
                Recent Transactions
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest activity
              </p>
            </div>
            <Link
              to="/transactions"
              className="inline-flex items-center gap-1 text-xs font-medium text-electric-600 hover:text-electric-700"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="py-6">
              <EmptyState
                icon={Wallet}
                title="No transactions yet"
                description="Record your first income or expense to populate your dashboard."
                actionLabel="Add Transaction"
                onAction={() => setModalOpen(true)}
              />
            </div>
          ) : (
            <div className="mt-4 divide-y divide-slate-100 dark:divide-navy-800">
              {recentTransactions.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between py-2.5">
                  <div className="min-w-0 pr-3">
                    <p className="truncate text-sm font-medium text-navy-900 dark:text-white">
                      {tx.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {tx.categoryName} · {formatDate(tx.date, dateFormat)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-semibold tabular-nums ${
                      tx.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-navy-900 dark:text-slate-100'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <TransactionModal
        open={modalOpen}
        categories={categories}
        paymentMethods={paymentMethods}
        onClose={() => setModalOpen(false)}
        onSave={handleAddTransaction}
      />
    </div>
  );
};
