import { supabase } from './supabase';
import {
  Budget,
  Category,
  CeshBackupPayload,
  CurrencyCode,
  DateFormatOption,
  PaymentMethod,
  SavingsGoal,
  ThemeMode,
  Transaction,
  TransactionInput,
  TransactionType,
  UserProfile,
} from '../types';
import {
  DEFAULT_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_CATEGORIES,
  DEFAULT_PAYMENT_METHODS,
} from './constants';

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Check your environment variables.');
  }
  return supabase;
}

function mapProfile(row: Record<string, unknown>): UserProfile {
  return {
    uid: String(row.id),
    fullName: String(row.full_name),
    email: String(row.email),
    currency: (row.currency as CurrencyCode) || 'INR',
    theme: (row.theme as ThemeMode) || 'light',
    dateFormat: (row.date_format as DateFormatOption) || 'DD/MM/YYYY',
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapTransaction(row: Record<string, unknown>): Transaction {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    title: String(row.title),
    amount: Number(row.amount),
    type: row.type as TransactionType,
    categoryId: String(row.category_id),
    categoryName: String(row.category_name),
    paymentMethod: String(row.payment_method),
    date: String(row.date),
    description: String(row.description || ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapCategory(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    name: String(row.name),
    type: row.type as TransactionType,
    icon: String(row.icon || 'Tag'),
    isDefault: Boolean(row.is_default),
    createdAt: String(row.created_at),
  };
}

function mapBudget(row: Record<string, unknown>): Budget {
  return {
    id: String(row.id),
    name: String(row.name),
    categoryId: row.category_id ? String(row.category_id) : null,
    limit: Number(row.limit),
    month: Number(row.month),
    year: Number(row.year),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapSavingsGoal(row: Record<string, unknown>): SavingsGoal {
  return {
    id: String(row.id),
    name: String(row.name),
    targetAmount: Number(row.target_amount),
    currentAmount: Number(row.current_amount),
    targetDate: String(row.target_date),
    description: String(row.description || ''),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapPaymentMethod(row: Record<string, unknown>): PaymentMethod {
  return {
    id: String(row.id),
    name: String(row.name),
    isDefault: Boolean(row.is_default),
    createdAt: String(row.created_at),
  };
}

export async function createUserProfileAndDefaults(params: {
  uid: string;
  fullName: string;
  email: string;
}): Promise<UserProfile> {
  const client = requireSupabase();

  const { data: existing, error: fetchErr } = await client
    .from('profiles')
    .select('*')
    .eq('id', params.uid)
    .maybeSingle();

  if (fetchErr) throw fetchErr;

  let profileRow = existing;
  if (!profileRow) {
    const { data: inserted, error: insertErr } = await client
      .from('profiles')
      .insert({
        id: params.uid,
        full_name: params.fullName.trim(),
        email: params.email.trim().toLowerCase(),
        currency: 'INR',
        theme: 'light',
        date_format: 'DD/MM/YYYY',
      })
      .select()
      .single();
    if (insertErr) throw insertErr;
    profileRow = inserted;
  }

  // Seed default categories if empty
  const { count: catCount, error: catCountErr } = await client
    .from('categories')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', params.uid);

  if (!catCountErr && (catCount ?? 0) === 0) {
    const allDefaults = [...DEFAULT_EXPENSE_CATEGORIES, ...DEFAULT_INCOME_CATEGORIES].map(
      (cat) => ({
        user_id: params.uid,
        name: cat.name,
        type: cat.type,
        icon: cat.icon,
        is_default: true,
      })
    );
    const { error: seedCatErr } = await client.from('categories').insert(allDefaults);
    if (seedCatErr) throw seedCatErr;
  }

  // Seed default payment methods if empty
  const { count: pmCount, error: pmCountErr } = await client
    .from('payment_methods')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', params.uid);

  if (!pmCountErr && (pmCount ?? 0) === 0) {
    const pmRows = DEFAULT_PAYMENT_METHODS.map((name) => ({
      user_id: params.uid,
      name,
      is_default: true,
    }));
    const { error: seedPmErr } = await client.from('payment_methods').insert(pmRows);
    if (seedPmErr) throw seedPmErr;
  }

  return mapProfile(profileRow as Record<string, unknown>);
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .select('*')
    .eq('id', uid)
    .maybeSingle();
  if (error) throw error;
  return data ? mapProfile(data as Record<string, unknown>) : null;
}

export async function updateUserProfile(
  uid: string,
  updates: Partial<{
    fullName: string;
    currency: CurrencyCode;
    theme: ThemeMode;
    dateFormat: DateFormatOption;
  }>
): Promise<void> {
  const client = requireSupabase();
  const dbUpdates: Record<string, unknown> = {};
  if (updates.fullName !== undefined) dbUpdates.full_name = updates.fullName.trim();
  if (updates.currency !== undefined) dbUpdates.currency = updates.currency;
  if (updates.theme !== undefined) dbUpdates.theme = updates.theme;
  if (updates.dateFormat !== undefined) dbUpdates.date_format = updates.dateFormat;

  const { error } = await client.from('profiles').update(dbUpdates).eq('id', uid);
  if (error) throw error;
}

// TRANSACTIONS
export async function fetchUserTransactions(uid: string): Promise<Transaction[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('transactions')
    .select('*')
    .eq('user_id', uid)
    .order('date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((r) => mapTransaction(r as Record<string, unknown>));
}

export async function addTransaction(
  uid: string,
  input: TransactionInput
): Promise<Transaction> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('transactions')
    .insert({
      user_id: uid,
      title: input.title.trim(),
      amount: Math.round(input.amount * 100) / 100,
      type: input.type,
      category_id: input.categoryId,
      category_name: input.categoryName,
      payment_method: input.paymentMethod,
      date: input.date,
      description: (input.description || '').trim(),
    })
    .select()
    .single();
  if (error) throw error;
  return mapTransaction(data as Record<string, unknown>);
}

export async function updateTransaction(
  uid: string,
  transactionId: string,
  input: TransactionInput
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('transactions')
    .update({
      title: input.title.trim(),
      amount: Math.round(input.amount * 100) / 100,
      type: input.type,
      category_id: input.categoryId,
      category_name: input.categoryName,
      payment_method: input.paymentMethod,
      date: input.date,
      description: (input.description || '').trim(),
    })
    .eq('id', transactionId)
    .eq('user_id', uid);
  if (error) throw error;
}

export async function deleteTransaction(uid: string, transactionId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('transactions')
    .delete()
    .eq('id', transactionId)
    .eq('user_id', uid);
  if (error) throw error;
}

// CATEGORIES
export async function fetchUserCategories(uid: string): Promise<Category[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('categories')
    .select('*')
    .eq('user_id', uid)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map((r) => mapCategory(r as Record<string, unknown>));
}

export async function addCategory(
  uid: string,
  input: { name: string; type: TransactionType; icon: string }
): Promise<Category> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('categories')
    .insert({
      user_id: uid,
      name: input.name.trim(),
      type: input.type,
      icon: input.icon,
      is_default: false,
    })
    .select()
    .single();
  if (error) throw error;
  return mapCategory(data as Record<string, unknown>);
}

export async function updateCategory(
  uid: string,
  categoryId: string,
  updates: { name: string; icon: string }
): Promise<void> {
  const client = requireSupabase();
  const trimmedName = updates.name.trim();

  const { error: catErr } = await client
    .from('categories')
    .update({ name: trimmedName, icon: updates.icon })
    .eq('id', categoryId)
    .eq('user_id', uid);
  if (catErr) throw catErr;

  const { error: txErr } = await client
    .from('transactions')
    .update({ category_name: trimmedName })
    .eq('category_id', categoryId)
    .eq('user_id', uid);
  if (txErr) throw txErr;
}

export async function deleteCategoryWithReassignment(
  uid: string,
  categoryId: string,
  replacementCategory?: Category
): Promise<void> {
  const client = requireSupabase();

  if (replacementCategory) {
    const { error: txErr } = await client
      .from('transactions')
      .update({
        category_id: replacementCategory.id,
        category_name: replacementCategory.name,
      })
      .eq('category_id', categoryId)
      .eq('user_id', uid);
    if (txErr) throw txErr;

    const { error: budgetErr } = await client
      .from('budgets')
      .update({
        category_id: replacementCategory.id,
        name: replacementCategory.name,
      })
      .eq('category_id', categoryId)
      .eq('user_id', uid);
    if (budgetErr) throw budgetErr;
  }

  const { error } = await client
    .from('categories')
    .delete()
    .eq('id', categoryId)
    .eq('user_id', uid);
  if (error) throw error;
}

// BUDGETS
export async function fetchUserBudgets(uid: string): Promise<Budget[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('budgets')
    .select('*')
    .eq('user_id', uid);
  if (error) throw error;
  return (data || []).map((r) => mapBudget(r as Record<string, unknown>));
}

export async function addBudget(
  uid: string,
  input: { name: string; categoryId: string | null; limit: number; month: number; year: number }
): Promise<Budget> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('budgets')
    .insert({
      user_id: uid,
      name: input.name.trim(),
      category_id: input.categoryId,
      limit: Math.round(input.limit * 100) / 100,
      month: input.month,
      year: input.year,
    })
    .select()
    .single();
  if (error) throw error;
  return mapBudget(data as Record<string, unknown>);
}

export async function updateBudget(
  uid: string,
  budgetId: string,
  updates: { name: string; categoryId: string | null; limit: number }
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('budgets')
    .update({
      name: updates.name.trim(),
      category_id: updates.categoryId,
      limit: Math.round(updates.limit * 100) / 100,
    })
    .eq('id', budgetId)
    .eq('user_id', uid);
  if (error) throw error;
}

export async function deleteBudget(uid: string, budgetId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('budgets')
    .delete()
    .eq('id', budgetId)
    .eq('user_id', uid);
  if (error) throw error;
}

// SAVINGS GOALS
export async function fetchSavingsGoals(uid: string): Promise<SavingsGoal[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('savings_goals')
    .select('*')
    .eq('user_id', uid)
    .order('target_date', { ascending: true });
  if (error) throw error;
  return (data || []).map((r) => mapSavingsGoal(r as Record<string, unknown>));
}

export async function addSavingsGoal(
  uid: string,
  input: {
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    description?: string;
  }
): Promise<SavingsGoal> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('savings_goals')
    .insert({
      user_id: uid,
      name: input.name.trim(),
      target_amount: Math.round(input.targetAmount * 100) / 100,
      current_amount: Math.round(input.currentAmount * 100) / 100,
      target_date: input.targetDate,
      description: (input.description || '').trim(),
    })
    .select()
    .single();
  if (error) throw error;
  return mapSavingsGoal(data as Record<string, unknown>);
}

export async function updateSavingsGoal(
  uid: string,
  goalId: string,
  updates: {
    name: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    description?: string;
  }
): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('savings_goals')
    .update({
      name: updates.name.trim(),
      target_amount: Math.round(updates.targetAmount * 100) / 100,
      current_amount: Math.round(updates.currentAmount * 100) / 100,
      target_date: updates.targetDate,
      description: (updates.description || '').trim(),
    })
    .eq('id', goalId)
    .eq('user_id', uid);
  if (error) throw error;
}

export async function deleteSavingsGoal(uid: string, goalId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('savings_goals')
    .delete()
    .eq('id', goalId)
    .eq('user_id', uid);
  if (error) throw error;
}

// PAYMENT METHODS
export async function fetchPaymentMethods(uid: string): Promise<PaymentMethod[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('payment_methods')
    .select('*')
    .eq('user_id', uid)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data || []).map((r) => mapPaymentMethod(r as Record<string, unknown>));
}

export async function addPaymentMethod(uid: string, name: string): Promise<PaymentMethod> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('payment_methods')
    .insert({
      user_id: uid,
      name: name.trim(),
      is_default: false,
    })
    .select()
    .single();
  if (error) throw error;
  return mapPaymentMethod(data as Record<string, unknown>);
}

export async function deletePaymentMethod(uid: string, methodId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client
    .from('payment_methods')
    .delete()
    .eq('id', methodId)
    .eq('user_id', uid);
  if (error) throw error;
}

// BACKUP RESTORE (with duplicate prevention & strict UID isolation)
export async function restoreFromBackup(
  uid: string,
  backup: CeshBackupPayload
): Promise<{ importedTransactions: number; skippedDuplicates: number }> {
  const client = requireSupabase();

  const existingTxs = await fetchUserTransactions(uid);
  const existingIds = new Set(existingTxs.map((t) => t.id));
  const existingSignatures = new Set(
    existingTxs.map((t) => `${t.date}|${t.title.toLowerCase()}|${t.amount}|${t.type}`)
  );

  let skippedDuplicates = 0;
  const rowsToInsert: Record<string, unknown>[] = [];

  for (const tx of backup.transactions) {
    const sig = `${tx.date}|${tx.title.trim().toLowerCase()}|${tx.amount}|${tx.type}`;
    if (existingIds.has(tx.id) || existingSignatures.has(sig)) {
      skippedDuplicates++;
      continue;
    }

    rowsToInsert.push({
      user_id: uid,
      title: tx.title.trim(),
      amount: Math.round(tx.amount * 100) / 100,
      type: tx.type,
      category_id: tx.categoryId || 'other',
      category_name: tx.categoryName || 'Other',
      payment_method: tx.paymentMethod || 'Other',
      date: tx.date,
      description: tx.description || '',
    });
    existingSignatures.add(sig);
  }

  if (rowsToInsert.length > 0) {
    const { error } = await client.from('transactions').insert(rowsToInsert);
    if (error) throw error;
  }

  // Restore missing categories
  const existingCats = await fetchUserCategories(uid);
  const catKeys = new Set(existingCats.map((c) => `${c.type}:${c.name.toLowerCase()}`));
  const missingCats = backup.categories
    .filter((cat) => {
      const key = `${cat.type}:${cat.name.trim().toLowerCase()}`;
      if (catKeys.has(key)) return false;
      catKeys.add(key);
      return true;
    })
    .map((cat) => ({
      user_id: uid,
      name: cat.name.trim(),
      type: cat.type,
      icon: cat.icon || 'Tag',
      is_default: Boolean(cat.isDefault),
    }));

  if (missingCats.length > 0) {
    const { error } = await client.from('categories').insert(missingCats);
    if (error) throw error;
  }

  // Restore missing payment methods
  const existingPMs = await fetchPaymentMethods(uid);
  const pmKeys = new Set(existingPMs.map((p) => p.name.toLowerCase()));
  const missingPMs = backup.paymentMethods
    .filter((pm) => {
      const key = pm.name.trim().toLowerCase();
      if (pmKeys.has(key)) return false;
      pmKeys.add(key);
      return true;
    })
    .map((pm) => ({
      user_id: uid,
      name: pm.name.trim(),
      is_default: Boolean(pm.isDefault),
    }));

  if (missingPMs.length > 0) {
    const { error } = await client.from('payment_methods').insert(missingPMs);
    if (error) throw error;
  }

  return { importedTransactions: rowsToInsert.length, skippedDuplicates };
}

// ACCOUNT DELETION CLEANUP
export async function deleteAllUserData(uid: string): Promise<void> {
  const client = requireSupabase();
  // Call self-service RPC (deletes auth.users row, cascading to all tables)
  const { error: rpcErr } = await client.rpc('delete_own_account');
  if (!rpcErr) return;

  // Fallback: delete user-scoped rows directly if RPC is unavailable
  await client.from('transactions').delete().eq('user_id', uid);
  await client.from('budgets').delete().eq('user_id', uid);
  await client.from('savings_goals').delete().eq('user_id', uid);
  await client.from('categories').delete().eq('user_id', uid);
  await client.from('payment_methods').delete().eq('user_id', uid);
  await client.from('profiles').delete().eq('id', uid);
}
