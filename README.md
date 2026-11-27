# CESH — Personal Finance Management Platform

**Developed under the CETA technology brand**  
*Your money. Your control.*

CESH is a multi-user personal finance management web application built with React, TypeScript, Vite, Tailwind CSS, Recharts, Supabase Authentication, and PostgreSQL with Row Level Security (RLS). Each registered user operates inside a strictly isolated private workspace enforced at the database level via `auth.uid()`.

---

## Features

- **Authentication**: Sign up (with password strength validation), Login, Forgot Password, Reset Password, User Profile, Secure Logout, and Account Deletion.
- **Dashboard**: Total Balance (all-time), Monthly Income, Monthly Expenses, Net Savings, Month/Year selector, Recent Transactions, Budget Progress, and Recharts visualizations (Income vs Expenses, Daily Spending, Category Breakdown).
- **Transactions**: Add Income/Expense, Edit, Delete (with confirmation), View Details, Search by title, Filter by type/category/date range, Sort by date/amount, Pagination, Desktop table & Mobile card layouts.
- **Categories**: Separate default Income and Expense categories, custom category creation, renaming, Lucide icon picker, and safe deletion with transaction/budget reassignment.
- **Budgets**: Monthly overall and category-specific budgets with 80% warning and >100% exceeded-budget alerts.
- **Reports & Analytics**: Monthly income/expense/savings reports, annual overview, daily spending trend, category analysis, and `.xlsx` report export.
- **Savings Goals**: Goal tracking with target amount, saved amount, target date, and progress bar (tracked separately from bank/account balances).
- **Payment Methods**: Label-only organization (Cash, Bank transfer, UPI, Debit card, Credit card, Other, plus custom labels). Never collects card numbers, CVVs, or PINs.
- **Data Export & Backup**: Export transactions to CSV and Excel (`.xlsx`), download full JSON backups, and restore from JSON backups with owner UID verification and duplicate prevention.
- **Themes & Currencies**: Light and Dark mode, plus INR (₹), USD ($), EUR (€), GBP (£), and AED display formatting.

---

## Supabase & Vercel Setup Guide

### 1. Create a Supabase Project
1. Go to [Supabase](https://supabase.com/) and create a new project.
2. Choose a strong database password and select your preferred region.

### 2. Run the Database Schema & Row Level Security (RLS)
1. In your Supabase Dashboard, open **SQL Editor > New Query**.
2. Copy the entire contents of `supabase/schema.sql` and click **Run**.
3. This creates all 6 tables (`profiles`, `categories`, `payment_methods`, `transactions`, `budgets`, `savings_goals`), indexes, `updated_at` triggers, strict `auth.uid()` Row Level Security policies, and the `delete_own_account()` RPC.

### 3. Configure Supabase Authentication
1. Open **Authentication > Providers > Email** and ensure **Email** is enabled.
2. *(Recommended for immediate onboarding)* Under **Authentication > Providers > Email**, disable **Confirm email** if you want users to sign in immediately after registration, or keep it enabled for email verification.
3. Under **Authentication > URL Configuration**, set **Site URL** to your local/production URL (e.g. `http://localhost:5173` or `https://your-app.vercel.app`) and add `https://your-app.vercel.app/reset-password` to **Redirect URLs**.

### 4. Configure Environment Variables
1. Copy `.env.example` to `.env` in the project root:
   ```bash
   cp .env.example .env
   ```
2. Fill in your Supabase credentials from **Project Settings > API**:
   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
   *(Never place `service_role` keys in `VITE_` frontend environment variables.)*

### 5. Run the Project Locally
```bash
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### 6. Deploy to Vercel
1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import the repository in [Vercel](https://vercel.com/).
3. Set the Framework Preset to **Vite** (`npm run build`, output directory `dist`).
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under **Project Settings > Environment Variables**.
5. Deploy. `vercel.json` is included to handle SPA client-side routing rewrites.

---

## Verification Checklist (Post-Deployment)
1. Register two separate accounts (Account A and Account B) and verify each starts with default categories and payment methods.
2. Add transactions, budgets, and savings goals in Account A; confirm Account B cannot view or query Account A's records (enforced by PostgreSQL RLS).
3. Edit and delete transactions; verify Total Balance, Monthly Income, Monthly Expenses, and Net Savings update accurately.
4. Test budget warnings at 80% and >100% spending.
5. Export CSV, Excel (`.xlsx`), and JSON backup; test JSON restore and verify duplicate transactions are skipped and foreign UID backups are rejected.
6. Test Logout, session restoration on refresh, and Forgot/Reset Password flow.
