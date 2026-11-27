import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Category, PaymentMethod, Transaction, TransactionInput, TransactionType } from '../../types';
import { getTodayIso } from '../../lib/calculations';
import { isValidIsoDate, parsePositiveAmount } from '../../lib/validation';

interface TransactionModalProps {
  open: boolean;
  initialData?: Transaction | null;
  defaultType?: TransactionType;
  categories: Category[];
  paymentMethods: PaymentMethod[];
  onClose: () => void;
  onSave: (input: TransactionInput) => Promise<void>;
}

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  initialData,
  defaultType = 'expense',
  categories,
  paymentMethods,
  onClose,
  onSave,
}) => {
  const [type, setType] = useState<TransactionType>(defaultType);
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('');
  const [date, setDate] = useState(getTodayIso());
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredCategories = categories.filter((c) => c.type === type);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (initialData) {
      setType(initialData.type);
      setTitle(initialData.title);
      setAmount(String(initialData.amount));
      setCategoryId(initialData.categoryId);
      setPaymentMethod(initialData.paymentMethod);
      setDate(initialData.date);
      setDescription(initialData.description || '');
    } else {
      setType(defaultType);
      setTitle('');
      setAmount('');
      const firstCat = categories.find((c) => c.type === defaultType);
      setCategoryId(firstCat?.id || '');
      setPaymentMethod(paymentMethods[0]?.name || 'Cash');
      setDate(getTodayIso());
      setDescription('');
    }
  }, [open, initialData, defaultType, categories, paymentMethods]);

  useEffect(() => {
    if (!open) return;
    const exists = filteredCategories.some((c) => c.id === categoryId);
    if (!exists && filteredCategories.length > 0) {
      setCategoryId(filteredCategories[0].id);
    }
  }, [type, filteredCategories, categoryId, open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!title.trim()) {
      setError('Please enter a transaction title.');
      return;
    }

    const parsedAmount = parsePositiveAmount(amount);
    if (parsedAmount === null) {
      setError('Amount must be a positive finite number.');
      return;
    }

    if (!isValidIsoDate(date)) {
      setError('Please enter a valid date.');
      return;
    }

    const selectedCat = filteredCategories.find((c) => c.id === categoryId);
    if (!selectedCat) {
      setError('Please select a valid category.');
      return;
    }

    setSubmitting(true);
    try {
      await onSave({
        title: title.trim(),
        amount: parsedAmount,
        type,
        categoryId: selectedCat.id,
        categoryName: selectedCat.name,
        paymentMethod: paymentMethod || 'Other',
        date,
        description: description.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm">
      <div className="card w-full max-w-lg p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-navy-800">
          <h2 className="text-lg font-semibold text-navy-900 dark:text-white">
            {initialData ? 'Edit Transaction' : 'New Transaction'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-navy-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Type Toggle */}
          <div className="grid grid-cols-2 gap-2 rounded-lg bg-slate-100 p-1 dark:bg-navy-950">
            <button
              type="button"
              onClick={() => setType('expense')}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                type === 'expense'
                  ? 'bg-white text-navy-900 shadow-sm dark:bg-navy-800 dark:text-white'
                  : 'text-slate-600 hover:text-navy-900 dark:text-slate-400'
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType('income')}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${
                type === 'income'
                  ? 'bg-white text-emerald-600 shadow-sm dark:bg-navy-800 dark:text-emerald-400'
                  : 'text-slate-600 hover:text-navy-900 dark:text-slate-400'
              }`}
            >
              Income
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-navy-900 dark:text-slate-200">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={type === 'income' ? 'e.g. Monthly Salary' : 'e.g. Grocery Run'}
                maxLength={140}
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-navy-900 dark:text-slate-200">
                Amount
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="input-field tabular-nums"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-navy-900 dark:text-slate-200">
                Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="input-field"
                required
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-navy-900 dark:text-slate-200">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="input-field"
                required
              >
                {filteredCategories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-navy-900 dark:text-slate-200">
                Payment method
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="input-field"
                required
              >
                {paymentMethods.map((pm) => (
                  <option key={pm.id} value={pm.name}>
                    {pm.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-sm font-medium text-navy-900 dark:text-slate-200">
                Description (optional)
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Notes or reference..."
                className="input-field resize-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-navy-800">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={submitting} className="btn-primary">
              {submitting
                ? 'Saving...'
                : initialData
                ? 'Save changes'
                : `Add ${type}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
