import React, { useMemo, useState } from 'react';
import { Plus, PieChart as PieIcon, AlertTriangle, Edit2, Trash2, X } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useFinanceData } from '../contexts/FinanceDataContext';
import { useToast } from '../contexts/ToastContext';
import { calculateBudgetProgress, formatCurrency } from '../lib/calculations';
import { MONTH_NAMES } from '../lib/constants';
import { addBudget, deleteBudget, updateBudget } from '../lib/db';
import { parsePositiveAmount } from '../lib/validation';
import { Budget } from '../types';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';

export const Budgets: React.FC = () => {
  const { user, profile } = useAuth();
  const { budgets, transactions, categories, refreshBudgets } = useFinanceData();
  const { showToast } = useToast();

  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const currency = profile?.currency || 'INR';

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );

  const progressList = useMemo(
    () => calculateBudgetProgress(budgets, transactions, selectedMonth, selectedYear),
    [budgets, transactions, selectedMonth, selectedYear]
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [budgetScope, setBudgetScope] = useState<'overall' | string>('overall');
  const [limitInput, setLimitInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deletingBudget, setDeletingBudget] = useState<Budget | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const openCreateModal = () => {
    setEditingBudget(null);
    setBudgetScope('overall');
    setLimitInput('');
    setModalOpen(true);
  };

  const openEditModal = (b: Budget) => {
    setEditingBudget(b);
    setBudgetScope(b.categoryId === null ? 'overall' : b.categoryId);
    setLimitInput(String(b.limit));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const parsedLimit = parsePositiveAmount(limitInput);
    if (parsedLimit === null) {
      showToast('error', 'Budget limit must be a positive number.');
      return;
    }

    const isOverall = budgetScope === 'overall';
    const selectedCat = expenseCategories.find((c) => c.id === budgetScope);
    const name = isOverall ? 'Monthly Overall Budget' : selectedCat?.name || 'Category Budget';
    const categoryId = isOverall ? null : budgetScope;

    setSubmitting(true);
    try {
      if (editingBudget) {
        await updateBudget(user.id, editingBudget.id, {
          name,
          categoryId,
          limit: parsedLimit,
        });
        showToast('success', 'Budget updated.');
      } else {
        await addBudget(user.id, {
          name,
          categoryId,
          limit: parsedLimit,
          month: selectedMonth,
          year: selectedYear,
        });
        showToast('success', 'Budget created.');
      }
      await refreshBudgets();
      setModalOpen(false);
    } catch {
      showToast('error', 'Failed to save budget.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!user || !deletingBudget) return;
    setDeleteLoading(true);
    try {
      await deleteBudget(user.id, deletingBudget.id);
      await refreshBudgets();
      showToast('success', 'Budget deleted.');
      setDeletingBudget(null);
    } catch {
      showToast('error', 'Failed to delete budget.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const yearOptions = [now.getFullYear() - 1, now.getFullYear(), now.getFullYear() + 1];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
            Budgets
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Track monthly overall and category spending limits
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

          <button type="button" onClick={openCreateModal} className="btn-primary py-2">
            <Plus className="h-4 w-4" />
            Set Budget
          </button>
        </div>
      </div>

      {progressList.length === 0 ? (
        <EmptyState
          icon={PieIcon}
          title={`No budgets for ${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}`}
          description="Set a monthly overall budget or category-specific spending limits to stay on track."
          actionLabel="Set Budget"
          onAction={openCreateModal}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {progressList.map((bp) => {
            const isWarning = bp.status === 'warning';
            const isExceeded = bp.status === 'exceeded';

            return (
              <div key={bp.budget.id} className="card p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:bg-navy-800 dark:text-slate-300">
                      {bp.budget.categoryId === null ? 'Overall Monthly' : 'Category'}
                    </span>
                    <h2 className="mt-2 text-base font-semibold text-navy-900 dark:text-white">
                      {bp.budget.name}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(bp.budget)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-electric-600 dark:hover:bg-navy-800"
                      title="Edit budget"
                    >
                      <Edit2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingBudget(bp.budget)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      title="Delete budget"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between">
                  <div>
                    <span className="text-xl font-bold tabular-nums text-navy-900 dark:text-white">
                      {formatCurrency(bp.spent, currency)}
                    </span>
                    <span className="ml-1.5 text-xs text-slate-500">
                      of {formatCurrency(bp.budget.limit, currency)}
                    </span>
                  </div>
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      isExceeded
                        ? 'text-rose-600'
                        : isWarning
                        ? 'text-amber-600'
                        : 'text-electric-600'
                    }`}
                  >
                    {bp.percentage}%
                  </span>
                </div>

                <div className="mt-2.5 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-navy-800">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isExceeded
                        ? 'bg-rose-600'
                        : isWarning
                        ? 'bg-amber-500'
                        : 'bg-electric-600'
                    }`}
                    style={{ width: `${Math.min(bp.percentage, 100)}%` }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-slate-500 dark:text-slate-400">
                    {bp.remaining >= 0
                      ? `${formatCurrency(bp.remaining, currency)} remaining`
                      : `${formatCurrency(Math.abs(bp.remaining), currency)} over budget`}
                  </span>
                </div>

                {isWarning && (
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Warning: You have used {bp.percentage}% of this budget.
                  </div>
                )}

                {isExceeded && (
                  <div className="mt-3 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    Budget exceeded! Spending is at {bp.percentage}% of your limit.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create/Edit Budget Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-navy-800">
              <h2 className="text-base font-semibold text-navy-900 dark:text-white">
                {editingBudget ? 'Edit Budget' : 'Set Monthly Budget'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-navy-900 dark:text-slate-200">
                  Budget Scope
                </label>
                <select
                  value={budgetScope}
                  onChange={(e) => setBudgetScope(e.target.value)}
                  className="input-field"
                >
                  <option value="overall">Monthly Overall Budget</option>
                  {expenseCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      Category: {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-navy-900 dark:text-slate-200">
                  Spending Limit ({currency})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={limitInput}
                  onChange={(e) => setLimitInput(e.target.value)}
                  placeholder="0.00"
                  className="input-field tabular-nums"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Saving...' : 'Save Budget'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingBudget)}
        title="Delete budget?"
        description={`Remove "${deletingBudget?.name}" for ${MONTH_NAMES[selectedMonth - 1]} ${selectedYear}?`}
        loading={deleteLoading}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingBudget(null)}
      />
    </div>
  );
};
