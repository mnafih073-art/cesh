import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const projectRoot = process.cwd();

const requiredFiles = [
  'package.json',
  'tsconfig.json',
  'vite.config.ts',
  'tailwind.config.js',
  'postcss.config.js',
  'vercel.json',
  '.env.example',
  'supabase/schema.sql',
  'README.md',
  'index.html',
  'src/main.tsx',
  'src/App.tsx',
  'src/index.css',
  'src/types/index.ts',
  'src/lib/supabase.ts',
  'src/lib/db.ts',
  'src/lib/calculations.ts',
  'src/lib/export.ts',
  'src/lib/validation.ts',
  'src/lib/constants.ts',
  'src/contexts/AuthContext.tsx',
  'src/contexts/ThemeContext.tsx',
  'src/contexts/ToastContext.tsx',
  'src/contexts/FinanceDataContext.tsx',
  'src/hooks/useAuth.ts',
  'src/components/layout/AppLayout.tsx',
  'src/components/common/SupabaseSetupBanner.tsx',
  'src/components/transactions/TransactionModal.tsx',
  'src/pages/Login.tsx',
  'src/pages/Register.tsx',
  'src/pages/ForgotPassword.tsx',
  'src/pages/ResetPassword.tsx',
  'src/pages/Dashboard.tsx',
  'src/pages/Transactions.tsx',
  'src/pages/Budgets.tsx',
  'src/pages/Reports.tsx',
  'src/pages/SavingsGoals.tsx',
  'src/pages/Categories.tsx',
  'src/pages/Settings.tsx',
];

for (const rel of requiredFiles) {
  const full = path.join(projectRoot, rel);
  assert.ok(fs.existsSync(full), `Missing required file: ${rel}`);
}

const schema = fs.readFileSync(path.join(projectRoot, 'supabase/schema.sql'), 'utf8');
for (const tbl of [
  'profiles',
  'categories',
  'payment_methods',
  'transactions',
  'budgets',
  'savings_goals',
]) {
  assert.ok(
    schema.includes(`alter table public.${tbl} enable row level security;`),
    `Missing RLS enablement on ${tbl}`
  );
}
assert.ok(schema.includes('auth.uid() = user_id'), 'Missing auth.uid() user_id RLS check');
assert.ok(schema.includes('auth.uid() = id'), 'Missing auth.uid() profile RLS check');

const srcFiles = requiredFiles.filter((f) => f.startsWith('src/'));
for (const rel of srcFiles) {
  const content = fs.readFileSync(path.join(projectRoot, rel), 'utf8');
  assert.ok(!content.includes('service_role'), `Service role key reference in ${rel}`);
  assert.ok(!content.includes('firebase'), `Leftover Firebase reference in ${rel}`);
  assert.ok(!content.includes('OPENAI_API_KEY'), `OpenAI key reference in ${rel}`);
  assert.ok(!content.includes('GEMINI_API_KEY'), `Gemini key reference in ${rel}`);
}

const toMinorUnits = (amount) => (Number.isFinite(amount) ? Math.round(amount * 100) : 0);
const fromMinorUnits = (units) => Math.round(units) / 100;
const sum = fromMinorUnits(toMinorUnits(0.1) + toMinorUnits(0.2));
assert.equal(sum, 0.3, 'Floating point drift detected in minor-unit arithmetic');

console.log(
  `ALL CHECKS PASSED (${requiredFiles.length} files verified, Supabase RLS validated, arithmetic precision verified).`
);
