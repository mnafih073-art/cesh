import React, { useMemo, useState } from 'react';
import { Plus, Edit2, Trash2, X, Lock } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useFinanceData } from '../contexts/FinanceDataContext';
import { useToast } from '../contexts/ToastContext';
import { AVAILABLE_CATEGORY_ICONS } from '../lib/constants';
import {
  addCategory,
  deleteCategoryWithReassignment,
  updateCategory,
} from '../lib/db';
import { Category, TransactionType } from '../types';
import { CategoryIcon } from '../components/common/CategoryIcon';

export const Categories: React.FC = () => {
  const { user } = useAuth();
  const {
    categories,
    transactions,
    budgets,
    refreshCategories,
    refreshTransactions,
    refreshBudgets,
  } = useFinanceData();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<TransactionType>('expense');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('Tag');
  const [submitting, setSubmitting] = useState(false);

  // Safe deletion state
  const [deletingCat, setDeletingCat] = useState<Category | null>(null);
  const [replacementId, setReplacementId] = useState('');
  const [deleteLoading, setDeleteLoading] = useState(false);

  const tabCategories = useMemo(
    () => categories.filter((c) => c.type === activeTab),
    [categories, activeTab]
  );

  const usageCount = (catId: string) => {
    const txCount = transactions.filter((t) => t.categoryId === catId).length;
    const budgetCount = budgets.filter((b) => b.categoryId === catId).length;
    return txCount + budgetCount;
  };

  const openCreate = () => {
    setEditingCat(null);
    setName('');
    setIcon(activeTab === 'expense' ? 'Tag' : 'Wallet');
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditingCat(cat);
    setName(cat.name);
    setIcon(cat.icon);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !name.trim()) return;

    setSubmitting(true);
    try {
      if (editingCat) {
        await updateCategory(user.id, editingCat.id, { name, icon });
        await Promise.all([refreshCategories(), refreshTransactions()]);
        showToast('success', 'Category updated.');
      } else {
        await addCategory(user.id, { name, type: activeTab, icon });
        await refreshCategories();
        showToast('success', 'Custom category created.');
      }
      setModalOpen(false);
    } catch {
      showToast('error', 'Failed to save category.');
    } finally {
      setSubmitting(false);
    }
  };

  const initiateDelete = (cat: Category) => {
    const alternatives = categories.filter(
      (c) => c.type === cat.type && c.id !== cat.id
    );
    setReplacementId(alternatives[0]?.id || '');
    setDeletingCat(cat);
  };

  const handleDeleteConfirm = async () => {
    if (!user || !deletingCat) return;
    const inUse = usageCount(deletingCat.id) > 0;
    const replacement = inUse
      ? categories.find((c) => c.id === replacementId)
      : undefined;

    if (inUse && !replacement) {
      showToast('error', 'Please select a replacement category.');
      return;
    }

    setDeleteLoading(true);
    try {
      await deleteCategoryWithReassignment(user.id, deletingCat.id, replacement);
      await Promise.all([
        refreshCategories(),
        refreshTransactions(),
        refreshBudgets(),
      ]);
      showToast('success', 'Category deleted.');
      setDeletingCat(null);
    } catch {
      showToast('error', 'Failed to delete category.');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
            Categories
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            Organize income and expense categories separately
          </p>
        </div>

        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus className="h-4 w-4" />
          New {activeTab === 'expense' ? 'Expense' : 'Income'} Category
        </button>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-navy-800 dark:bg-navy-900">
        <button
          type="button"
          onClick={() => setActiveTab('expense')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'expense'
              ? 'bg-electric-600 text-white'
              : 'text-slate-600 hover:text-navy-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          Expense Categories
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('income')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            activeTab === 'income'
              ? 'bg-electric-600 text-white'
              : 'text-slate-600 hover:text-navy-900 dark:text-slate-400 dark:hover:text-white'
          }`}
        >
          Income Categories
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {tabCategories.map((cat) => {
          const used = usageCount(cat.id);
          return (
            <div key={cat.id} className="card flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-electric-50 text-electric-600 dark:bg-electric-950/60 dark:text-electric-400">
                  <CategoryIcon name={cat.icon} className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-navy-900 dark:text-white">
                      {cat.name}
                    </span>
                    {cat.isDefault && (
                      <span className="inline-flex items-center gap-0.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-navy-800">
                        <Lock className="h-2.5 w-2.5" /> Default
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {used} {used === 1 ? 'record' : 'records'}
                  </p>
                </div>
              </div>

              {!cat.isDefault && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-electric-600 dark:hover:bg-navy-800"
                    title="Rename or change icon"
                  >
                    <Edit2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => initiateDelete(cat)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    title="Delete custom category"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Create/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-navy-800">
              <h2 className="text-base font-semibold text-navy-900 dark:text-white">
                {editingCat ? 'Edit Category' : 'New Custom Category'}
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
                <label className="mb-1.5 block text-sm font-medium">Category Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={60}
                  placeholder="e.g. Subscriptions"
                  className="input-field"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium">Icon</label>
                <div className="grid grid-cols-6 gap-2">
                  {AVAILABLE_CATEGORY_ICONS.map((ic) => (
                    <button
                      key={ic}
                      type="button"
                      onClick={() => setIcon(ic)}
                      className={`flex h-10 items-center justify-center rounded-lg border transition-colors ${
                        icon === ic
                          ? 'border-electric-600 bg-electric-50 text-electric-600 dark:bg-electric-950/60'
                          : 'border-slate-200 text-slate-500 hover:bg-slate-50 dark:border-navy-800'
                      }`}
                    >
                      <CategoryIcon name={ic} className="h-4 w-4" />
                    </button>
                  ))}
                </div>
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
                  {submitting ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Safe Delete with Replacement Category Modal */}
      {deletingCat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-md p-6 shadow-xl">
            <h3 className="text-base font-semibold text-navy-900 dark:text-white">
              Delete "{deletingCat.name}"?
            </h3>

            {usageCount(deletingCat.id) > 0 ? (
              <div className="mt-3 space-y-3">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  This category is currently used by {usageCount(deletingCat.id)} record(s).
                  Choose a replacement category to reassign them before deletion:
                </p>
                <select
                  value={replacementId}
                  onChange={(e) => setReplacementId(e.target.value)}
                  className="input-field"
                >
                  {categories
                    .filter((c) => c.type === deletingCat.type && c.id !== deletingCat.id)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                No transactions or budgets use this category. It can be safely deleted.
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeletingCat(null)}
                disabled={deleteLoading}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleteLoading}
                className="btn-danger"
              >
                {deleteLoading ? 'Deleting...' : 'Delete Category'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
