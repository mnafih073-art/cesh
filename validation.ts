import { CeshBackupPayload } from '../types';

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed);
}

export interface PasswordStrengthResult {
  score: number; // 0-4
  label: 'Weak' | 'Fair' | 'Good' | 'Strong';
  isValid: boolean;
  errors: string[];
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const errors: string[] = [];
  if (password.length < 8) errors.push('At least 8 characters');
  if (!/[A-Z]/.test(password)) errors.push('One uppercase letter');
  if (!/[a-z]/.test(password)) errors.push('One lowercase letter');
  if (!/[0-9]/.test(password)) errors.push('One number');
  if (!/[^A-Za-z0-9]/.test(password)) errors.push('One special character');

  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const labels: Record<number, 'Weak' | 'Fair' | 'Good' | 'Strong'> = {
    0: 'Weak',
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };

  return {
    score,
    label: labels[score],
    isValid: errors.length === 0,
    errors,
  };
}

export function parsePositiveAmount(raw: string | number): number | null {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.round(num * 100) / 100;
}

export function parseNonNegativeAmount(raw: string | number): number | null {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.round(num * 100) / 100;
}

export function isValidIsoDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function mapAuthError(error: unknown): string {
  const message =
    typeof error === 'object' && error !== null && 'message' in error
      ? String((error as { message: unknown }).message)
      : '';
  const lower = message.toLowerCase();

  if (lower.includes('already registered') || lower.includes('user already exists')) {
    return 'An account with this email address already exists.';
  }
  if (lower.includes('invalid login credentials') || lower.includes('invalid credentials')) {
    return 'Invalid email or password. Please check your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please confirm your email address using the link sent to your inbox before signing in.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts. Please wait a few minutes before trying again.';
  }
  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'Access denied. You do not have permission to access this record.';
  }
  if (lower.includes('network') || lower.includes('failed to fetch')) {
    return 'Network unavailable. Please check your internet connection and try again.';
  }
  if (message) return message;
  return 'An unexpected error occurred. Please try again.';
}

export function validateBackupPayload(
  raw: unknown,
  currentUid: string
): { valid: true; data: CeshBackupPayload } | { valid: false; error: string } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Invalid backup file format. Expected JSON object.' };
  }

  const obj = raw as Record<string, unknown>;
  if (typeof obj.version !== 'string' || typeof obj.ownerUid !== 'string') {
    return { valid: false, error: 'Backup file is missing required CESH metadata.' };
  }

  if (obj.ownerUid !== currentUid) {
    return {
      valid: false,
      error:
        'Security block: This backup belongs to a different user account and cannot be imported.',
    };
  }

  if (
    !Array.isArray(obj.transactions) ||
    !Array.isArray(obj.categories) ||
    !Array.isArray(obj.budgets) ||
    !Array.isArray(obj.savingsGoals) ||
    !Array.isArray(obj.paymentMethods)
  ) {
    return { valid: false, error: 'Backup file is missing one or more required data collections.' };
  }

  for (const tx of obj.transactions) {
    if (
      !tx ||
      typeof tx !== 'object' ||
      typeof (tx as Record<string, unknown>).title !== 'string' ||
      typeof (tx as Record<string, unknown>).amount !== 'number' ||
      !Number.isFinite((tx as Record<string, unknown>).amount as number) ||
      ((tx as Record<string, unknown>).amount as number) <= 0 ||
      !['income', 'expense'].includes(String((tx as Record<string, unknown>).type)) ||
      !isValidIsoDate(String((tx as Record<string, unknown>).date))
    ) {
      return { valid: false, error: 'Backup contains invalid transaction records.' };
    }
  }

  return { valid: true, data: raw as CeshBackupPayload };
}
