import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  Budget,
  Category,
  PaymentMethod,
  SavingsGoal,
  Transaction,
} from '../types';
import {
  fetchPaymentMethods,
  fetchSavingsGoals,
  fetchUserBudgets,
  fetchUserCategories,
  fetchUserTransactions,
} from '../lib/db';
import { useAuth } from '../hooks/useAuth';

interface FinanceDataContextValue {
  transactions: Transaction[];
  categories: Category[];
  budgets: Budget[];
  savingsGoals: SavingsGoal[];
  paymentMethods: PaymentMethod[];
  loading: boolean;
  error: string | null;
  refreshAll: () => Promise<void>;
  refreshTransactions: () => Promise<void>;
  refreshCategories: () => Promise<void>;
  refreshBudgets: () => Promise<void>;
  refreshGoals: () => Promise<void>;
  refreshPaymentMethods: () => Promise<void>;
}

const FinanceDataContext = createContext<FinanceDataContextValue | undefined>(undefined);

export const FinanceDataProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refreshAll = useCallback(async () => {
    if (!user) {
      setTransactions([]);
      setCategories([]);
      setBudgets([]);
      setSavingsGoals([]);
      setPaymentMethods([]);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [txs, cats, bdgs, goals, pms] = await Promise.all([
        fetchUserTransactions(user.id),
        fetchUserCategories(user.id),
        fetchUserBudgets(user.id),
        fetchSavingsGoals(user.id),
        fetchPaymentMethods(user.id),
      ]);
      setTransactions(txs);
      setCategories(cats);
      setBudgets(bdgs);
      setSavingsGoals(goals);
      setPaymentMethods(pms);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load your financial records.'
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const refreshTransactions = useCallback(async () => {
    if (!user) return;
    setTransactions(await fetchUserTransactions(user.id));
  }, [user]);

  const refreshCategories = useCallback(async () => {
    if (!user) return;
    setCategories(await fetchUserCategories(user.id));
  }, [user]);

  const refreshBudgets = useCallback(async () => {
    if (!user) return;
    setBudgets(await fetchUserBudgets(user.id));
  }, [user]);

  const refreshGoals = useCallback(async () => {
    if (!user) return;
    setSavingsGoals(await fetchSavingsGoals(user.id));
  }, [user]);

  const refreshPaymentMethods = useCallback(async () => {
    if (!user) return;
    setPaymentMethods(await fetchPaymentMethods(user.id));
  }, [user]);

  return (
    <FinanceDataContext.Provider
      value={{
        transactions,
        categories,
        budgets,
        savingsGoals,
        paymentMethods,
        loading,
        error,
        refreshAll,
        refreshTransactions,
        refreshCategories,
        refreshBudgets,
        refreshGoals,
        refreshPaymentMethods,
      }}
    >
      {children}
    </FinanceDataContext.Provider>
  );
};

export function useFinanceData() {
  const ctx = useContext(FinanceDataContext);
  if (!ctx) {
    throw new Error('useFinanceData must be used within FinanceDataProvider');
  }
  return ctx;
}
