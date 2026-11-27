import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Edit2,
  Trash2,
  Eye,
  ArrowUpDown,
  ArrowLeftRight,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useFinanceData } from '../contexts/FinanceDataContext';
import { useToast } from '../contexts/ToastContext';
import { formatCurrency, formatDate } from '../lib/calculations';
import { exportTransactionsToCsv, exportTransactionsToExcel } from '../lib/export';
import { addTransaction, deleteTransaction, updateTransaction } from '../lib/db';
import { Transaction, TransactionInput, TransactionType } from '../types';
import { TransactionModal } from '../components/transactions/TransactionModal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { EmptyState } from '../components/common/EmptyState';

const PAGE_SIZE = 10;

export const Transactions: React.FC = () => {
  const { user, profile } = useAuth();
  const { transactions, categories, paymentMethods, loading, refreshTransactions } =
    useFinanceData();
  const { showToast } = useToast();

  const currency = profile?.currency || 'INR';
  const dateFormat = profile?.dateFormat || 'DD/MM/YYYY';

  // Filters & Sorting
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);

  // Modals
  const [modalOpen, setModalOpen] = useState(false);
  const [defaultType, setDefaultType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [viewingTx, setViewingTx] = useState<Transaction | null>(null);
  const [deletingTx, setDeletingTx] = useState<Transaction | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (q && !tx.title.toLowerCase().includes(q)) return false;
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
      if (startDate && tx.date < startDate) return false;
      if (endDate && tx.date > endDate) return false;
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'date') {
        return sortDir === 'desc'
          ? b.date.localeCompare(a.date)
          : a.date.localeCompare(b.date);
      }
      return sortDir === 'desc' ? b.amount - a.amount : a.amount - b.amount;
    });

    return list;
  }, [transactions, search, typeFilter, categoryFilter, startDate, endDate, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / PAGE_SIZE));
  const paginatedTransactions = filteredTransactions.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  const handleToggleSort = (field: 'date' | 'amount') => {
    if (sortBy === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(field);
      setSortDir('desc');
    }
    setPage(1);
  };

  const handleSave = async (input: TransactionInput) => {
    if (!user) return;
    if (editingTx) {
      await updateTransaction(user.id, editingTx.id, input);
      showToast('success', 'Transaction updated.');
    } else {
      await addTransaction(user.id, input);
      showToast('success', 'Transaction added.');
    }
    await refreshTransactions();
  };

  const handleDeleteConfirm = async () => {
    if (!user || !deletingTx) return;
    setDeleteLoading(true);
    try {
      await deleteTransaction(user.id, deletingTx.id);
      await refreshTransactions();
      showToast('success', 'Transaction deleted.');
      setDeletingTx(null);
    } catch {
      showToast('error', 'Failed to delete transaction.');
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
            Transactions
          </h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {filteredTransactions.length} matching records
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportTransactionsToCsv(filteredTransactions, currency)}
            disabled={filteredTransactions.length === 0}
            className="btn-secondary py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => exportTransactionsToExcel(filteredTransactions, currency)}
            disabled={filteredTransactions.length === 0}
            className="btn-secondary py-2 text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Excel
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingTx(null);
              setDefaultType('income');
              setModalOpen(true);
            }}
            className="btn-secondary py-2 text-xs text-emerald-700 dark:text-emerald-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Income
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingTx(null);
              setDefaultType('expense');
              setModalOpen(true);
            }}
            className="btn-primary py-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Expense
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by title..."
              className="input-field pl-9"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value as 'all' | TransactionType);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="all">All types</option>
            <option value="income">Income only</option>
            <option value="expense">Expenses only</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="input-field"
          >
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.type})
              </option>
            ))}
          </select>

          <input
            type="date"
            value={startDate}
            onChange={(e) => {
              setStartDate(e.target.value);
              setPage(1);
            }}
            aria-label="Start date"
            className="input-field"
          />

          <input
            type="date"
            value={endDate}
            onChange={(e) => {
              setEndDate(e.target.value);
              setPage(1);
            }}
            aria-label="End date"
            className="input-field"
          />
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="card p-8 text-center text-sm text-slate-500">
          Loading transactions...
        </div>
      ) : filteredTransactions.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title="No transactions found"
          description="Try adjusting your filters or record a new transaction."
          actionLabel="Add Transaction"
          onAction={() => {
            setEditingTx(null);
            setModalOpen(true);
          }}
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="card hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-navy-800 dark:bg-navy-950 dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('date')}
                        className="inline-flex items-center gap-1 hover:text-navy-900 dark:hover:text-white"
                      >
                        Date <ArrowUpDown className="h-3.5 w-3.5" />
                      </button>
                    </th>
                    <th className="px-5 py-3.5">Title</th>
                    <th className="px-5 py-3.5">Category</th>
                    <th className="px-5 py-3.5">Method</th>
                    <th className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleSort('amount')}
                        className="inline-flex items-center gap-1 hover:text-navy-900 dark:hover:text-white"
                      >
                        Amount <ArrowUpDown className="h-3.5 w-3.5" />
                      </button>
                    </th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
                  {paginatedTransactions.map((tx) => (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-slate-50/70 dark:hover:bg-navy-800/40"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 text-slate-600 dark:text-slate-400">
                        {formatDate(tx.date, dateFormat)}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-navy-900 dark:text-white">
                        {tx.title}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 dark:bg-navy-800 dark:text-slate-300">
                          {tx.categoryName}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600 dark:text-slate-400">
                        {tx.paymentMethod}
                      </td>
                      <td
                        className={`whitespace-nowrap px-5 py-3.5 text-right font-semibold tabular-nums ${
                          tx.type === 'income'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-navy-900 dark:text-slate-100'
                        }`}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setViewingTx(tx)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900 dark:hover:bg-navy-800"
                            title="View details"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTx(tx);
                              setModalOpen(true);
                            }}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-electric-600 dark:hover:bg-navy-800"
                            title="Edit"
                          >
                            <Edit2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingTx(tx)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                            title="Delete"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Cards */}
          <div className="space-y-3 md:hidden">
            {paginatedTransactions.map((tx) => (
              <div key={tx.id} className="card p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-navy-900 dark:text-white">{tx.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {tx.categoryName} · {tx.paymentMethod} · {formatDate(tx.date, dateFormat)}
                    </p>
                  </div>
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      tx.type === 'income'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-navy-900 dark:text-white'
                    }`}
                  >
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                </div>
                <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-100 pt-2.5 dark:border-navy-800">
                  <button
                    type="button"
                    onClick={() => setViewingTx(tx)}
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTx(tx);
                      setModalOpen(true);
                    }}
                    className="btn-secondary px-2.5 py-1 text-xs"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingTx(tx)}
                    className="btn-danger px-2.5 py-1 text-xs"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Page {page} of {totalPages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Previous
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="btn-secondary px-3 py-1.5 text-xs"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* View Transaction Details Modal */}
      {viewingTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-navy-800">
              <h3 className="text-base font-semibold text-navy-900 dark:text-white">
                Transaction Details
              </h3>
              <button
                type="button"
                onClick={() => setViewingTx(null)}
                className="rounded p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Title</dt>
                <dd className="font-medium text-navy-900 dark:text-white">{viewingTx.title}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Amount</dt>
                <dd className="font-bold tabular-nums text-navy-900 dark:text-white">
                  {formatCurrency(viewingTx.amount, currency)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Type</dt>
                <dd className="capitalize">{viewingTx.type}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Category</dt>
                <dd>{viewingTx.categoryName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Payment Method</dt>
                <dd>{viewingTx.paymentMethod}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Date</dt>
                <dd>{formatDate(viewingTx.date, dateFormat)}</dd>
              </div>
              {viewingTx.description && (
                <div>
                  <dt className="text-slate-500">Description</dt>
                  <dd className="mt-1 rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-navy-950">
                    {viewingTx.description}
                  </dd>
                </div>
              )}
              <div className="flex justify-between text-xs text-slate-400">
                <dt>Record ID</dt>
                <dd className="font-mono">{viewingTx.id}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}

      <TransactionModal
        open={modalOpen}
        initialData={editingTx}
        defaultType={defaultType}
        categories={categories}
        paymentMethods={paymentMethods}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSave}
      />

      <ConfirmDialog
        open={Boolean(deletingTx)}
        title="Delete transaction?"
        description={`Are you sure you want to permanently delete "${deletingTx?.title}"? This action cannot be undone.`}
        loading={deleteLoading}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeletingTx(null)}
      />
    </div>
  );
};
