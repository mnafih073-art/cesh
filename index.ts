export type CurrencyCode = 'INR' | 'USD' | 'EUR' | 'GBP' | 'AED';
export type ThemeMode = 'light' | 'dark';
export type DateFormatOption = 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
export type TransactionType = 'income' | 'expense';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  dateFormat: DateFormatOption;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  title: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  categoryName: string;
  paymentMethod: string;
  date: string; // YYYY-MM-DD
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionInput {
  title: string;
  amount: number;
  type: TransactionType;
  categoryId: string;
  categoryName: string;
  paymentMethod: string;
  date: string;
  description?: string;
}

export interface Category {
  id: string;
  name: string;
  type: TransactionType;
  icon: string;
  isDefault: boolean;
  createdAt: string;
}

export interface Budget {
  id: string;
  name: string;
  categoryId: string | null; // null = monthly overall budget
  limit: number;
  month: number; // 1-12
  year: number;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetProgress {
  budget: Budget;
  spent: number;
  remaining: number;
  percentage: number;
  status: 'healthy' | 'warning' | 'exceeded';
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate: string; // YYYY-MM-DD
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  isDefault?: boolean;
  createdAt: string;
}

export interface CeshBackupPayload {
  version: string;
  exportedAt: string;
  ownerUid: string;
  profile: {
    fullName: string;
    currency: CurrencyCode;
    theme: ThemeMode;
    dateFormat: DateFormatOption;
  };
  categories: Category[];
  paymentMethods: PaymentMethod[];
  transactions: Transaction[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}
