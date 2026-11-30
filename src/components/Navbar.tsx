import React, { useState } from 'react';
import { Workspace } from '../types/finance.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { formatCurrency } from '../utils/persianDate.ts';
import {
  Wallet,
  Plus,
  Moon,
  Sun,
  ChevronDown,
  RotateCcw,
  Globe
} from 'lucide-react';

interface NavbarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
  workspaces: Workspace[];
  currentWorkspace: Workspace | null;
  onSelectWorkspace: (ws: Workspace) => void;
  onOpenNewWorkspaceModal: () => void;
  onOpenNewTransactionModal: () => void;
  onResetDemoData: () => void;
  pendingReceivablesCount?: number;
  isDark: boolean;
  toggleDark: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  workspaces,
  currentWorkspace,
  onSelectWorkspace,
  onOpenNewWorkspaceModal,
  onOpenNewTransactionModal,
  onResetDemoData,
  pendingReceivablesCount = 0,
  isDark,
  toggleDark
}) => {
  const [wsDropdownOpen, setWsDropdownOpen] = useState(false);
  const { lang, toggleLang, t } = useLanguage();

  const navItems = [
    { id: 'dashboard', label: t('navDashboard') },
    { id: 'transactions', label: t('navTransactions') },
    { id: 'receivables', label: t('navReceivables'), count: pendingReceivablesCount },
    { id: 'accounts', label: t('navAccounts') },
    { id: 'contacts', label: t('navContacts') },
    { id: 'reports', label: t('navReports') },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 md:gap-8">
        {/* Zone 1: Brand title & Workspace Switcher */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-xs">
              <Wallet className="w-5 h-5" />
            </div>
            <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              {t('brandName')}
            </span>
          </div>

          <div className="h-5 w-px bg-slate-200 dark:bg-slate-800 hidden sm:block" />

          {/* Workspace Switcher Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setWsDropdownOpen(!wsDropdownOpen)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-200/70 dark:border-slate-700"
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: currentWorkspace?.color || '#10b981' }}
              />
              <span className="max-w-[120px] truncate font-medium">
                {currentWorkspace?.name || t('workspaceDefault')}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {wsDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  onClick={() => setWsDropdownOpen(false)}
                />
                <div className="absolute start-0 mt-2 w-72 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 p-2 z-30 space-y-1">
                  <div className="px-2 py-1.5 text-[11px] font-semibold text-slate-400">
                    {t('workspacesTitle')}
                  </div>
                  {workspaces.map(ws => (
                    <button
                      key={ws.id}
                      onClick={() => {
                        onSelectWorkspace(ws);
                        setWsDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs transition-colors ${
                        currentWorkspace?.id === ws.id
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: ws.color }}
                        />
                        <span className="truncate">{ws.name}</span>
                      </div>
                      <div className="text-end shrink-0">
                        <div className="text-[11px] font-mono tabular-nums font-semibold">
                          {formatCurrency(ws.total_balance || 0, ws.currency_symbol, true, lang)}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {ws.accounts_count || 0} {t('accountShort')}
                        </div>
                      </div>
                    </button>
                  ))}

                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1">
                    <button
                      onClick={() => {
                        setWsDropdownOpen(false);
                        onOpenNewWorkspaceModal();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 transition-colors font-medium"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t('createNewWorkspace')}</span>
                    </button>

                    <button
                      onClick={() => {
                        setWsDropdownOpen(false);
                        onResetDemoData();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{t('resetDemoData')}</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden md:flex items-center gap-1 lg:gap-2">
          {navItems.map(item => {
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentTab(item.id)}
                className={`px-2.5 lg:px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span>{item.label}</span>
                {item.count !== undefined && item.count > 0 && (
                  <span className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                    isActive
                      ? 'bg-amber-400 text-slate-900 font-bold'
                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 font-bold'
                  }`}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Switch + Theme Toggle + Primary CTA */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-200/70 dark:border-slate-700/80 whitespace-nowrap shrink-0"
            title={lang === 'fa' ? 'Switch to English' : 'تغییر به فارسی'}
          >
            <Globe className="w-3.5 h-3.5 text-slate-400" />
            <span className="font-mono">{lang === 'fa' ? 'EN' : 'FA'}</span>
          </button>

          <button
            type="button"
            onClick={toggleDark}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            title={isDark ? t('lightMode') : t('darkMode')}
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenNewTransactionModal}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors shadow-xs whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">{t('newTransactionBtn')}</span>
            <span className="sm:hidden">{t('newTransactionShort')}</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation bar */}
      <div className="md:hidden flex items-center justify-around border-t border-slate-100 dark:border-slate-800/80 px-2 py-1.5 overflow-x-auto">
        {navItems.map(item => {
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentTab(item.id)}
              className={`px-2.5 py-1 text-xs rounded-md whitespace-nowrap ${
                isActive
                  ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                  : 'text-slate-500'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};
