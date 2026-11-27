import React from 'react';
import { ShieldAlert } from 'lucide-react';

export const SupabaseSetupBanner: React.FC = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-navy-950">
      <div className="card max-w-lg p-8">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-950/50 dark:text-amber-400">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold text-navy-900 dark:text-white">
          Supabase Configuration Required
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          CESH requires your Supabase project URL and anon key in{' '}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-navy-800">
            .env
          </code>{' '}
          to connect to Supabase Auth and PostgreSQL.
        </p>
        <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-400">
          <li>
            Copy <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-navy-800">.env.example</code> to{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-navy-800">.env</code>.
          </li>
          <li>
            Set <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-navy-800">VITE_SUPABASE_URL</code> and{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-navy-800">VITE_SUPABASE_ANON_KEY</code> from Supabase Project Settings &gt; API.
          </li>
          <li>Run <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs dark:bg-navy-800">supabase/schema.sql</code> in the Supabase SQL Editor.</li>
        </ol>
      </div>
    </div>
  );
};
