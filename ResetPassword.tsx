import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { evaluatePasswordStrength, mapAuthError } from '../lib/validation';

export const ResetPassword: React.FC = () => {
  const { user, completePasswordReset } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const strength = evaluatePasswordStrength(password);
    if (!strength.isValid) {
      setError(`Password requirements not met: ${strength.errors.join(', ')}.`);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await completePasswordReset(password);
      setDone(true);
      setTimeout(() => navigate('/dashboard'), 2000);
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12 dark:bg-navy-950">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-electric-600 text-xl font-bold text-white shadow-sm">
            C
          </div>
          <h1 className="mt-4 text-2xl font-bold tracking-tight text-navy-900 dark:text-white">
            Set a new password
          </h1>
          {user?.email && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              For {user.email}
            </p>
          )}
        </div>

        <div className="card p-6 sm:p-8">
          {done ? (
            <div className="text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
              <h2 className="mt-3 text-base font-semibold text-navy-900 dark:text-white">
                Password updated
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Redirecting you to your dashboard...
              </p>
              <Link to="/dashboard" className="btn-primary mt-5 w-full">
                Continue to Dashboard
              </Link>
            </div>
          ) : !user ? (
            <div className="text-center">
              <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
                Open this page using the password reset link sent to your email address.
              </p>
              <Link to="/forgot-password" className="btn-primary mt-5 w-full">
                Request a reset link
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-sm font-medium text-navy-900 dark:text-slate-200">
                  New password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter new strong password"
                    className="input-field pl-10"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-navy-900 dark:text-slate-200">
                  Confirm new password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="input-field pl-10"
                    required
                  />
                </div>
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full">
                {submitting ? 'Updating...' : 'Update password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
