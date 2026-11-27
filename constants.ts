import { CurrencyCode, DateFormatOption, TransactionType } from '../types';

export const CURRENCY_CONFIG: Record<
  CurrencyCode,
  { symbol: string; label: string; locale: string }
> = {
  INR: { symbol: '₹', label: 'INR (₹) — Indian Rupee', locale: 'en-IN' },
  USD: { symbol: '$', label: 'USD ($) — US Dollar', locale: 'en-US' },
  EUR: { symbol: '€', label: 'EUR (€) — Euro', locale: 'de-DE' },
  GBP: { symbol: '£', label: 'GBP (£) — British Pound', locale: 'en-GB' },
  AED: { symbol: 'AED', label: 'AED — UAE Dirham', locale: 'en-AE' },
};

export const DATE_FORMATS: { value: DateFormatOption; label: string }[] = [
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (e.g. 27/11/2026)' },
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (e.g. 11/27/2026)' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (e.g. 2026-11-27)' },
];

export const DEFAULT_EXPENSE_CATEGORIES: {
  name: string;
  type: TransactionType;
  icon: string;
}[] = [
  { name: 'Food', type: 'expense', icon: 'Utensils' },
  { name: 'Shopping', type: 'expense', icon: 'ShoppingBag' },
  { name: 'Education', type: 'expense', icon: 'GraduationCap' },
  { name: 'Transport', type: 'expense', icon: 'Car' },
  { name: 'Entertainment', type: 'expense', icon: 'Film' },
  { name: 'Bills', type: 'expense', icon: 'Receipt' },
  { name: 'Health', type: 'expense', icon: 'HeartPulse' },
  { name: 'Travel', type: 'expense', icon: 'Plane' },
  { name: 'Other', type: 'expense', icon: 'Tag' },
];

export const DEFAULT_INCOME_CATEGORIES: {
  name: string;
  type: TransactionType;
  icon: string;
}[] = [
  { name: 'Salary', type: 'income', icon: 'Briefcase' },
  { name: 'Business', type: 'income', icon: 'Building2' },
  { name: 'Allowance', type: 'income', icon: 'Wallet' },
  { name: 'Gift', type: 'income', icon: 'Gift' },
  { name: 'Freelance', type: 'income', icon: 'Laptop' },
  { name: 'Other', type: 'income', icon: 'PlusCircle' },
];

export const DEFAULT_PAYMENT_METHODS: string[] = [
  'Cash',
  'Bank transfer',
  'UPI',
  'Debit card',
  'Credit card',
  'Other',
];

export const AVAILABLE_CATEGORY_ICONS: string[] = [
  'Utensils',
  'ShoppingBag',
  'GraduationCap',
  'Car',
  'Film',
  'Receipt',
  'HeartPulse',
  'Plane',
  'Tag',
  'Briefcase',
  'Building2',
  'Wallet',
  'Gift',
  'Laptop',
  'PlusCircle',
  'Home',
  'Coffee',
  'Smartphone',
  'Zap',
  'ShieldCheck',
  'Music',
  'BookOpen',
  'Dumbbell',
  'Coins',
];

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const CHART_COLORS = [
  '#2563EB', // Electric Blue
  '#0F172A', // Deep Navy
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#8B5CF6', // Violet
  '#EC4899', // Pink
  '#06B6D4', // Cyan
  '#F97316', // Orange
  '#64748B', // Slate
];
