import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  User,
  CreditCard,
  Download,
  Upload,
  LogOut,
  Trash2,
  Plus,
  Tags,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useFinanceData } from '../contexts/FinanceDataContext';
import { useTheme } from '../contexts/ThemeContext';
import { useToast } from '../contexts/ToastContext';
import { CURRENCY_CONFIG, DATE_FORMATS } from '../lib/constants';
import {
  addPaymentMethod,
  deletePaymentMethod,
  restoreFromBackup,
} from '../lib/db';
import {
  downloadJsonBackup,
  exportTransactionsToCsv,
  exportTransactionsToExcel,
} from '../lib/export';
import { mapAuthError, validateBackupPayload } from '../lib/validation';
import { CurrencyCode, DateFormatOption, ThemeMode } from '../types';

export const Settings: React.FC = () => {
  const { user, profile, updateProfileSettings, logout, deleteAccount } = useAuth();
  const {
    transactions,
    categories,
    budgets,
    savingsGoals,
    paymentMethods,
    refreshPaymentMethods,
    refreshAll,
  } = useFinanceData();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(profile?.fullName || '');
  const [currency, setCurrency] = useState<CurrencyCode>(profile?.currency || 'INR');
  const [dateFormat, setDateFormat] = useState<DateFormatOption>(
    profile?.dateFormat || 'DD/MM/YYYY'
  );
  const [savingProfile, setSavingProfile] = useState(false);

  const [newMethod, setNewMethod] = useState('');
  const [addingMethod, setAddingMethod] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [restoring, setRestoring] = useState(false);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      showToast('error', 'Full name must be at least 2 characters.');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfileSettings({
        fullName: fullName.trim(),
        currency,
        dateFormat,
        theme,
      });
      showToast('success', 'Settings saved.');
    } catch (err) {
      showToast('error', mapAuthError(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleThemeChange = async (next: ThemeMode) => {
    setTheme(next);
    try {
      await updateProfileSettings({ theme: next });
    } catch {
      // Local theme still updated
    }
  };

  const handleAddPaymentMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !newMethod.trim()) return;
    setAddingMethod(true);
    try {
      await addPaymentMethod(user.id, newMethod.trim());
      setNewMethod('');
      await refreshPaymentMethods();
      showToast('success', 'Payment method added.');
    } catch {
      showToast('error', 'Failed to add payment method.');
    } finally {
      setAddingMethod(false);
    }
  };

  const handleDeleteMethod = async (id: string) => {
    if (!user) return;
    try {
      await deletePaymentMethod(user.id, id);
      await refreshPaymentMethods();
      showToast('success', 'Payment method removed.');
    } catch {
      showToast('error', 'Failed to remove payment method.');
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validation = validateBackupPayload(parsed, user.id);
      if (!validation.valid) {
        showToast('error', validation.error);
        return;
      }

      const result = await restoreFromBackup(user.id, validation.data);
      await refreshAll();
      showToast(
        'success',
        `Restored ${result.importedTransactions} transaction(s). Skipped ${result.skippedDuplicates} duplicate(s).`
      );
    } catch {
      showToast('error', 'Failed to parse or restore JSON backup file.');
    } finally {
      setRestoring(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletePassword) return;
    setDeletingAccount(true);
    try {
      await deleteAccount(deletePassword);
      showToast('info', 'Your account and all financial records have been deleted.');
      navigate('/register');
    } catch (err) {
      showToast('error', mapAuthError(err));
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
          Settings & Profile
        </h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Manage your account, display preferences, payment labels, and backups
        </p>
      </div>

      {/* Profile & Display Preferences */}
      <form onSubmit={handleSaveProfile} className="card space-y-5 p-6">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-navy-800">
          <User className="h-5 w-5 text-electric-600" />
          <h2 className="text-base font-semibold text-navy-900 dark:text-white">
            Profile & Preferences
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="input-field"
              required
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Email Address</label>
            <input
              type="email"
              value={profile?.email || ''}
              disabled
              className="input-field cursor-not-allowed bg-slate-50 opacity-75 dark:bg-navy-950"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Display Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="input-field"
            >
              {(Object.keys(CURRENCY_CONFIG) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {CURRENCY_CONFIG[code].label}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-slate-500">
              Changes currency formatting only; existing numeric amounts are not converted.
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium">Date Format</label>
            <select
              value={dateFormat}
              onChange={(e) => setDateFormat(e.target.value as DateFormatOption)}
              className="input-field"
            >
              {DATE_FORMATS.map((df) => (
                <option key={df.value} value={df.value}>
                  {df.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1.5 block text-sm font-medium">Appearance Theme</label>
            <div className="inline-flex rounded-lg border border-slate-200 p-1 dark:border-navy-700">
              <button
                type="button"
                onClick={() => handleThemeChange('light')}
                className={`rounded-md px-4 py-1.5 text-sm font-medium ${
                  theme === 'light'
                    ? 'bg-electric-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Light Mode
              </button>
              <button
                type="button"
                onClick={() => handleThemeChange('dark')}
                className={`rounded-md px-4 py-1.5 text-sm font-medium ${
                  theme === 'dark'
                    ? 'bg-electric-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Dark Mode
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={savingProfile} className="btn-primary">
            {savingProfile ? 'Saving...' : 'Save Preferences'}
          </button>
        </div>
      </form>

      {/* Payment Methods & Categories */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card space-y-4 p-6">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-navy-800">
            <CreditCard className="h-5 w-5 text-electric-600" />
            <h2 className="text-base font-semibold text-navy-900 dark:text-white">
              Payment Methods (Labels Only)
            </h2>
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Organize transactions by label. Never enter card numbers, CVVs, PINs, or banking
            credentials.
          </p>

          <form onSubmit={handleAddPaymentMethod} className="flex gap-2">
            <input
              type="text"
              value={newMethod}
              onChange={(e) => setNewMethod(e.target.value)}
              placeholder="Add custom label (e.g. HDFC Savings)"
              maxLength={50}
              className="input-field"
            />
            <button type="submit" disabled={addingMethod} className="btn-primary shrink-0">
              <Plus className="h-4 w-4" />
              Add
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {paymentMethods.map((pm) => (
              <span
                key={pm.id}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-navy-900 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-200"
              >
                {pm.name}
                {!pm.isDefault && (
                  <button
                    type="button"
                    onClick={() => handleDeleteMethod(pm.id)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Categories Shortcut + Data Backup */}
        <div className="card space-y-4 p-6">
          <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3 dark:border-navy-800">
            <Tags className="h-5 w-5 text-electric-600" />
            <h2 className="text-base font-semibold text-navy-900 dark:text-white">
              Categories & Data Backup
            </h2>
          </div>

          <Link
            to="/categories"
            className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm font-medium transition-colors hover:bg-slate-50 dark:border-navy-800 dark:hover:bg-navy-800"
          >
            <span>Manage Income & Expense Categories</span>
            <ArrowRight className="h-4 w-4 text-slate-400" />
          </Link>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => exportTransactionsToCsv(transactions, currency)}
              disabled={transactions.length === 0}
              className="btn-secondary justify-start"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={() => exportTransactionsToExcel(transactions, currency)}
              disabled={transactions.length === 0}
              className="btn-secondary justify-start"
            >
              <Download className="h-4 w-4" />
              Export Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => {
                if (!profile) return;
                downloadJsonBackup({
                  profile,
                  categories,
                  paymentMethods,
                  transactions,
                  budgets,
                  savingsGoals,
                });
              }}
              className="btn-secondary justify-start"
            >
              <Download className="h-4 w-4" />
              Download JSON Backup
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={restoring}
              className="btn-secondary justify-start"
            >
              <Upload className="h-4 w-4" />
              {restoring ? 'Restoring...' : 'Restore JSON Backup'}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleRestoreFile}
              className="hidden"
            />
          </div>
        </div>
      </div>

      {/* Security & Account Actions */}
      <div className="card flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/40">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-navy-900 dark:text-white">
              Account Session & Deletion
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              All records are strictly isolated to your authenticated UID.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={handleLogout} className="btn-secondary">
            <LogOut className="h-4 w-4" />
            Logout
          </button>
          <button
            type="button"
            onClick={() => setDeleteModalOpen(true)}
            className="btn-danger"
          >
            <Trash2 className="h-4 w-4" />
            Delete Account
          </button>
        </div>
      </div>

      {/* Account Deletion Confirmation */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4 backdrop-blur-sm">
          <div className="card w-full max-w-md p-6 shadow-xl">
            <h3 className="text-base font-semibold text-rose-600">
              Permanently delete your CESH account?
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              This will permanently erase your profile, transactions, budgets, categories, and
              savings goals. Enter your current password to confirm.
            </p>
            <form onSubmit={handleDeleteAccount} className="mt-4 space-y-4">
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Enter your current password"
                className="input-field"
                required
              />
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setDeleteModalOpen(false);
                    setDeletePassword('');
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={deletingAccount} className="btn-danger">
                  {deletingAccount ? 'Deleting...' : 'Confirm Deletion'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
