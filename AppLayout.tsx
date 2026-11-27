import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ArrowLeftRight,
  PieChart,
  BarChart3,
  Target,
  Tags,
  Settings,
  LogOut,
  Sun,
  Moon,
  User,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';

const DESKTOP_NAV = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/budgets', label: 'Budgets', icon: PieChart },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/savings', label: 'Savings Goals', icon: Target },
  { to: '/categories', label: 'Categories', icon: Tags },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const MOBILE_NAV = [
  { to: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
  { to: '/budgets', label: 'Budgets', icon: PieChart },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Profile', icon: User },
];

export const AppLayout: React.FC = () => {
  const { profile, logout, updateProfileSettings } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleToggleTheme = async () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    toggleTheme();
    try {
      await updateProfileSettings({ theme: nextTheme });
    } catch {
      // Theme still persisted locally
    }
  };

  const handleLogout = async () => {
    try {
      await logout();
      showToast('info', 'Signed out securely.');
      navigate('/login');
    } catch {
      showToast('error', 'Failed to sign out. Please try again.');
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-navy-900 dark:bg-navy-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white dark:border-navy-800 dark:bg-navy-900 lg:flex">
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-6 dark:border-navy-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-electric-600 text-white font-bold shadow-sm">
              C
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-navy-900 dark:text-white">
                CESH
              </span>
              <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                by CETA
              </span>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-electric-50 text-electric-600 dark:bg-electric-950/60 dark:text-electric-400'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900 dark:text-slate-400 dark:hover:bg-navy-800 dark:hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 dark:border-navy-800">
          <div className="mb-3 flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500 dark:bg-navy-950 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="truncate">Private workspace</span>
          </div>
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-navy-900 dark:text-white">
                {profile?.fullName || 'Account'}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                {profile?.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Logout"
              className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col pb-20 lg:pb-0">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md dark:border-navy-800 dark:bg-navy-900/90 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-electric-600 text-sm font-bold text-white">
              C
            </div>
            <div>
              <span className="text-sm font-bold text-navy-900 dark:text-white">CESH</span>
              <span className="ml-1 text-[10px] font-medium uppercase text-slate-400">
                CETA
              </span>
            </div>
          </div>

          <div className="hidden items-center gap-2 lg:flex">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Your money. Your control.
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300 sm:inline-flex">
              {profile?.currency || 'INR'}
            </span>
            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label="Toggle color theme"
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-50 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300 dark:hover:bg-navy-700"
            >
              {theme === 'light' ? (
                <Moon className="h-4 w-4" />
              ) : (
                <Sun className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:border-navy-700 dark:bg-navy-800 dark:text-slate-300 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 lg:hidden"
              aria-label="Logout"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-slate-200 bg-white/95 px-2 py-1.5 backdrop-blur-md dark:border-navy-800 dark:bg-navy-900/95 lg:hidden">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'text-electric-600 dark:text-electric-400'
                    : 'text-slate-500 hover:text-navy-900 dark:text-slate-400 dark:hover:text-white'
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
