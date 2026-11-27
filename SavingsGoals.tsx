import React, { useState } from 'react';
import { Plus, Target, Edit2, Trash2, X, Info } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useFinanceData } from '../contexts/FinanceDataContext';
import { useToast } from '../contexts/ToastContext';
import { formatCurrency, formatDate, getTodayIso } from '../lib/calculations';
import {
  addSavingsGoal,
  deleteSavingsGoal,
  updateSavingsGoal,
} from '../lib/db';
import {
  isValidIsoDate,
  parseNonNegativeAmount,
  parsePositiveAmount,
} from '../lib/validation';
import { SavingsGoal } from '../types';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';

export const SavingsGoals: React.FC = () => {
  const { user, profile } = useAuth();
  const { savingsGoals, refreshGoals } = useFinanceData();
  const { showToast } = useToast();

  const currency = profile?.currency || 'INR';
  const dateFormat = profile?.dateFormat || 'DD/MM/YYYY';

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<SavingsGoal | null>(null);
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [targetDate, setTargetDate] = useState(getTodayIso());
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deletingGoal, setDeletingGoal] = useState<SavingsGoal | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const openCreate = () => {
    setEditingGoal(null);
    setName('');
    setTargetAmount('');
    setCurrentAmount('0');
    setTargetDate(getTodayIso());
    setDescription('');
    setModalOpen(true);
  };

  const openEdit = (g: SavingsGoal) => {
    setEditingGoal(g);
    setName(g.name);
    setTargetAmount(String(g.targetAmount));
    setCurrentAmount(String(g.currentAmount));
    setTargetDate(g.targetDate);
    setDescription(g.description || '');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const target = parsePositiveAmount(targetAmount);
    const current = parseNonNegativeAmount(currentAmount);
    if (!name.trim()) {
      showToast('error', 'Please enter a goal name.');
      return;
    }
    if (target === null) {
      showToast('error', 'Target amount must be a positive number.');
      return;
    }
    if (current === null) {
      showToast('error', 'Current saved amount cannot be negative.');
      return;
    }
    if (!isValidIsoDate(targetDate)) {
      showToast('error', 'Please enter a valid target date.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingGoal) {
        await updateSavingsGoal(user.id, editingGoal.id, {
          name,
          targetAmount: target,
          currentAmount: current,
          targetDate,
          description,
        });
        showToast('success', 'Savings goal updated.');
      } else {
        await addSavingsGoal(user.id, {
          name,
          targetAmount: target,
          currentAmount: current,
          targetDate,
          description,
        });
        showToast('success', 'Savings goal created.');
      }
      await refreshGoals();
      setModalOpen(false);
    } catch {
      showToast('error', 'Failed to save goal.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!user || !deletingGoal) return;
    setDeleteLoading(true);
    try {
      await deleteSavingsGoal(user.id, deletingGoal.id);
      await refreshGoals();
      showToast('success', 'Savings goal deleted.');
      setDeletingGoal(null);
    } catch {
      showToast('error', 'Failed to delete savings goal.');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
            Savings Goals
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Track milestones toward your financial targets
          </p>
        </div>

        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          New Goal
        </button>
      </div>

      <div className="flex items-center gap-2.5 rounded-xl border border-electric-100 bg-electric-50/70 px-4 py-3 text-xs text-electric-900 dark:border-electric-900/60 dark:bg-electric-950/40 dark:text-electric-200">
        <Info className="h-4 w-4 shrink-0 text-electric-600" />
        Savings goals are private tracking records and are not added to your transaction-based
        account balance.
      </div>

      {savingsGoals.length === 0 ? (
        <EmptyState
          icon={Target}
          title="No savings goals yet"
          description="Create a goal for an emergency fund, travel, or a major purchase."
          actionLabel="Create Goal"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {savingsGoals.map((goal) => {
            const pct =
              goal.targetAmount > 0
                ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 1000) / 10)
                : 0;
            const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);

            return (
              <div key={goal.id} className="card flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-semibold text-navy-900 dark:text-white">
                      {goal.name}
                    </h2>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(goal)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-electric-600 dark:hover:bg-navy-800"
                      >
                        <Edit2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingGoal(goal)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {goal.description && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {goal.description}
                    </p>
                  )}

                  <div className="mt-4 flex items-baseline justify-between">
                    <span className="text-lg font-bold tabular-nums text-navy-900 dark:text-white">
                      {formatCurrency(goal.currentAmount, currency)}
                    </span>
                    <span className="text-xs font-semibold text-electric-600">{pct}%</span>
                  </div>

                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-navy-800">
                    <div
                      className="h-full rounded-full bg-electric-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-navy-800 dark:text-slate-400">
                  <span>
                    {remaining === 0
                      ? 'Goal reached!'
                      : `${formatCurrency(remaining, currency)} left`}
                  </span>
                  <span>Target: {formatDate(goal.targetDate, dateFormat)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-navy-800">
              <h2 className="text-base font-semibold text-navy-900 dark:text-white">
                {editingGoal ? 'Edit Savings Goal' : 'New Savings Goal'}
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
                <label className="mb-1.5 block text-sm font-medium">Goal Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Emergency Fund"
                  className="input-field"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Target ({currency})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={targetAmount}
                    onChange={(e) => setTargetAmount(e.target.value)}
                    className="input-field tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium">Saved ({currency})</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={currentAmount}
                    onChange={(e) => setCurrentAmount(e.target.value)}
                    className="input-field tabular-nums"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">Target Date</label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">Description (optional)</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="input-field resize-none"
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
                  {submitting ? 'Saving...' : 'Save Goal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deletingGoal)}
        title="Delete savings goal?"
        description={`Are you sure you want to delete "${deletingGoal?.name}"?`}
        loading={deleteLoading}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingGoal(null)}
      />
    </div>
  );
};
