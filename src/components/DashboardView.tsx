import React from 'react';
import {
  Workspace,
  WorkspaceSummary,
  BankAccount,
  Contact,
  Transaction,
  MonthlyReportItem
} from '../types/finance.ts';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownLeft,
  Scale,
  HandCoins,
  Landmark,
  Plus,
  ChevronLeft,
  ChevronRight,
  ArrowLeftRight,
  Layers,
  Clock
} from 'lucide-react';
import { formatCurrency, formatDateByLang } from '../utils/persianDate.ts';
import { formatCurrencyWords } from '../utils/numberToWords.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { CashflowChart } from './Charts/CashflowChart.tsx';

interface DashboardViewProps {
  workspace: Workspace;
  workspaces: Workspace[];
  summary: WorkspaceSummary | null;
  accounts: BankAccount[];
  contacts: Contact[];
  transactions: Transaction[];
  monthlyReport: MonthlyReportItem[];
  onSelectWorkspace: (ws: Workspace) => void;
  onOpenNewTransaction: () => void;
  onOpenNewAccount: () => void;
  onOpenNewContact: () => void;
  onSelectTab: (tab: string) => void;
  onSelectContactForStatement: (contact: Contact) => void;
  onEditTransaction: (tx: Transaction) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  workspace,
  workspaces,
  summary,
  accounts,
  contacts,
  transactions,
  monthlyReport,
  onSelectWorkspace,
  onOpenNewTransaction,
  onOpenNewAccount,
  onOpenNewContact,
  onSelectTab,
  onSelectContactForStatement,
  onEditTransaction
}) => {
  const { lang, isRtl, t } = useLanguage();
  const currencySymbol = workspace.currency_symbol || 'تومان';
  const ChevronDir = isRtl ? ChevronLeft : ChevronRight;

  // Get top receivables & payables
  const debtors = contacts.filter(c => (c.receivable_amount || 0) > 0);
  const creditors = contacts.filter(c => (c.payable_amount || 0) > 0);

  // Aggregate balances by currency across all workspaces
  const currencyTotals = workspaces.reduce<Record<string, number>>((acc, ws) => {
    const sym = ws.currency_symbol || 'تومان';
    acc[sym] = (acc[sym] || 0) + (ws.total_balance || 0);
    return acc;
  }, {});

  const totalAcrossSameCurrency = workspaces
    .filter(w => (w.currency_symbol || 'تومان') === currencySymbol)
    .reduce((sum, w) => sum + Math.max(0, w.total_balance || 0), 0);

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Total Liquidity */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 col-span-2 sm:col-span-1 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span>{t('totalLiquidity')}</span>
            <Wallet className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <div
            className="text-base sm:text-lg font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums"
            title={formatCurrencyWords(summary?.total_balance || 0, currencySymbol, lang)}
          >
            {formatCurrency(summary?.total_balance || 0, currencySymbol, true, lang)}
          </div>
          <span className="text-[10px] text-emerald-700 dark:text-emerald-400 mt-0.5 block leading-snug">
            {formatCurrencyWords(summary?.total_balance || 0, currencySymbol, lang)}
          </span>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {t('totalAccountsNote', { count: accounts.length })}
          </span>
        </div>

        {/* Monthly Income */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span>{t('monthlyIncome')}</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-500 shrink-0" />
          </div>
          <div
            className="text-base sm:text-lg font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums"
            title={formatCurrencyWords(summary?.monthly_income || 0, currencySymbol, lang)}
          >
            +{formatCurrency(summary?.monthly_income || 0, currencySymbol, true, lang)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">{t('monthlyIncomeNote')}</span>
        </div>

        {/* Monthly Expense */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span>{t('monthlyExpense')}</span>
            <ArrowUpRight className="w-4 h-4 text-rose-500 shrink-0" />
          </div>
          <div
            className="text-base sm:text-lg font-bold font-mono text-rose-600 dark:text-rose-400 tabular-nums"
            title={formatCurrencyWords(summary?.monthly_expense || 0, currencySymbol, lang)}
          >
            -{formatCurrency(summary?.monthly_expense || 0, currencySymbol, true, lang)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">{t('monthlyExpenseNote')}</span>
        </div>

        {/* Net Monthly Cashflow */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span>{t('monthlyNet')}</span>
            <Scale className="w-4 h-4 text-indigo-500 shrink-0" />
          </div>
          <div className={`text-base sm:text-lg font-bold font-mono tabular-nums ${
            (summary?.monthly_net || 0) >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-amber-600'
          }`}>
            {(summary?.monthly_net || 0) >= 0 ? '+' : ''}
            {formatCurrency(summary?.monthly_net || 0, currencySymbol, true, lang)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">{t('monthlyNetNote')}</span>
        </div>

        {/* Total Receivables (Loans Given + Pending Work Dues) */}
        <div
          onClick={() => onSelectTab('receivables')}
          className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs cursor-pointer hover:border-amber-400/70 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span>{t('totalReceivable')}</span>
            <HandCoins className="w-4 h-4 text-amber-500 shrink-0" />
          </div>
          <div
            className="text-base sm:text-lg font-bold font-mono text-amber-600 dark:text-amber-400 tabular-nums"
            title={formatCurrencyWords(summary?.total_receivable || 0, currencySymbol, lang)}
          >
            {formatCurrency(summary?.total_receivable || 0, currencySymbol, true, lang)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">
            {(summary?.pending_receivables_count || 0) > 0
              ? t('pendingDuesCount', { count: summary?.pending_receivables_count || 0 })
              : t('totalReceivableNote')}
          </span>
        </div>

        {/* Total Payables (Debts Taken) */}
        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span>{t('totalPayable')}</span>
            <Landmark className="w-4 h-4 text-purple-500 shrink-0" />
          </div>
          <div className="text-base sm:text-lg font-bold font-mono text-purple-600 dark:text-purple-400 tabular-nums">
            {formatCurrency(summary?.total_payable || 0, currencySymbol, true, lang)}
          </div>
          <span className="text-[11px] text-slate-400 mt-1 block">{t('totalPayableNote')}</span>
        </div>
      </div>

      {/* Current Balances & Workspace Breakdown */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('workspaceBalancesTitle')}
              </h3>
              <p className="text-xs text-slate-500">
                {t('workspaceBalancesSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {Object.entries(currencyTotals).map(([sym, total]) => (
              <div key={sym} className="text-end font-mono">
                <span className="text-[10px] text-slate-400 block font-sans">
                  {t('totalAllWorkspaces')} ({sym})
                </span>
                <span
                  className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums block"
                  title={formatCurrencyWords(total, sym, lang)}
                >
                  {formatCurrency(total, sym, true, lang)}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-sans block">
                  {formatCurrencyWords(total, sym, lang)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Stacked Allocation Bar for workspaces sharing primary currency */}
        {totalAcrossSameCurrency > 0 && workspaces.filter(w => (w.currency_symbol || 'تومان') === currencySymbol).length > 1 && (
          <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden flex gap-0.5">
            {workspaces
              .filter(w => (w.currency_symbol || 'تومان') === currencySymbol && (w.total_balance || 0) > 0)
              .map(ws => {
                const pct = Math.max(2, ((ws.total_balance || 0) / totalAcrossSameCurrency) * 100);
                return (
                  <div
                    key={ws.id}
                    style={{ width: `${pct}%`, backgroundColor: ws.color || '#10b981' }}
                    className="h-full transition-all duration-300"
                    title={`${ws.name}: ${formatCurrency(ws.total_balance || 0, ws.currency_symbol, true, lang)}`}
                  />
                );
              })}
          </div>
        )}

        {/* Per-Workspace Breakdown Columns */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {workspaces.map(ws => {
            const isCurrent = ws.id === workspace.id;
            const wsAccounts = ws.accounts || [];
            const sharePct =
              (ws.currency_symbol || 'تومان') === currencySymbol && totalAcrossSameCurrency > 0
                ? Math.round((Math.max(0, ws.total_balance || 0) / totalAcrossSameCurrency) * 100)
                : null;

            return (
              <div
                key={ws.id}
                onClick={() => onSelectWorkspace(ws)}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  isCurrent
                    ? 'border-emerald-500/60 bg-emerald-50/30 dark:bg-emerald-950/15'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/30 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: ws.color || '#10b981' }}
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                        {ws.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {t('accountsCountLabel', { count: ws.accounts_count || wsAccounts.length })}
                        {sharePct !== null && (
                          <>
                            <span className="mx-1.5">·</span>
                            <span>{t('shareOfTotal')}: {sharePct}%</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                    {isCurrent ? t('activeWorkspaceBadge') : t('switchToWorkspace')}
                  </span>
                </div>

                <div className="mb-3">
                  <div className="text-base font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
                    {formatCurrency(ws.total_balance || 0, ws.currency_symbol, true, lang)}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {formatCurrencyWords(ws.total_balance || 0, ws.currency_symbol, lang)}
                  </div>
                </div>

                {/* Account Balances inside this Workspace */}
                <div className="space-y-1.5 pt-2.5 border-t border-slate-200/70 dark:border-slate-800">
                  {wsAccounts.length === 0 ? (
                    <div className="text-[11px] text-slate-400">{t('noAccountsInWorkspace')}</div>
                  ) : (
                    wsAccounts.map(acc => (
                      <div key={acc.id} className="flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: acc.color || '#3b82f6' }}
                          />
                          <span className="text-slate-600 dark:text-slate-300 truncate">
                            {acc.bank_name} · {acc.account_title}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums font-medium text-slate-800 dark:text-slate-200 shrink-0 ms-2">
                          {formatCurrency(acc.current_balance, ws.currency_symbol, false, lang)}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Split: Cashflow Chart & Bank Accounts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cashflow Chart (2 Cols) */}
        <div className="lg:col-span-2 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('cashflowTrendTitle')}
              </h3>
              <p className="text-xs text-slate-500">
                {t('cashflowTrendSubtitle')}
              </p>
            </div>
            <button
              onClick={() => onSelectTab('reports')}
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-medium whitespace-nowrap shrink-0"
            >
              <span>{t('advancedAnalytics')}</span>
              <ChevronDir className="w-3.5 h-3.5" />
            </button>
          </div>

          <CashflowChart data={monthlyReport} currencySymbol={currencySymbol} />
        </div>

        {/* Bank Accounts Mini Cards (1 Col) */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('bankAccountsTitle')}
                </h3>
                <p className="text-xs text-slate-500">
                  {t('connectedAccountsCount', { count: accounts.length })}
                </p>
              </div>
              <button
                onClick={onOpenNewAccount}
                className="p-1.5 text-xs text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded-lg transition-colors flex items-center gap-1 font-medium whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>{t('newAccountBtn')}</span>
              </button>
            </div>

            <div className="space-y-3">
              {accounts.slice(0, 4).map(acc => (
                <div
                  key={acc.id}
                  className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: acc.color }} />
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                        {acc.bank_name}
                      </span>
                      <span className="text-[10px] text-slate-400 truncate">· {acc.account_title}</span>
                    </div>
                    {acc.card_number && (
                      <span className="text-[10px] font-mono text-slate-400 shrink-0" dir="ltr">
                        *{acc.card_number.slice(-4)}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">{t('currentBalanceLabel')}</span>
                    <span className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {formatCurrency(acc.current_balance, currencySymbol, true, lang)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={() => onSelectTab('accounts')}
            className="w-full mt-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 bg-slate-100 dark:bg-slate-800 rounded-xl transition-colors text-center"
          >
            {t('manageAllAccounts')}
          </button>
        </div>
      </div>

      {/* Secondary Split: Recent Transactions & Debt/Loan Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions Ledger (2 Cols) */}
        <div className="lg:col-span-2 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('recentTransactionsTitle')}
              </h3>
              <p className="text-xs text-slate-500">
                {t('recentTransactionsSubtitle')}
              </p>
            </div>
            <button
              onClick={() => onSelectTab('transactions')}
              className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-medium whitespace-nowrap shrink-0"
            >
              <span>{t('viewFullLedger')}</span>
              <ChevronDir className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {transactions.slice(0, 8).map(tx => {
              const isIncome = tx.type === 'income';
              const isExpense = tx.type === 'expense';
              const isReceivable = tx.type === 'receivable';
              const isLoan = tx.type === 'loan';
              const isDebt = tx.type === 'debt';
              const isTransfer = tx.type === 'transfer';
              const isPending = tx.status === 'pending';

              return (
                <div
                  key={tx.id}
                  onClick={() => onEditTransaction(tx)}
                  className="py-3 flex items-center justify-between hover:bg-slate-50/80 dark:hover:bg-slate-800/40 rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-2 rounded-xl shrink-0 ${
                      isIncome ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400' :
                      isExpense ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400' :
                      isReceivable ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400' :
                      isLoan ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400' :
                      isDebt ? 'bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400' :
                      'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400'
                    }`}>
                      {isIncome && <ArrowDownLeft className="w-4 h-4" />}
                      {isExpense && <ArrowUpRight className="w-4 h-4" />}
                      {isReceivable && <Clock className="w-4 h-4" />}
                      {isLoan && <HandCoins className="w-4 h-4" />}
                      {isDebt && <Landmark className="w-4 h-4" />}
                      {isTransfer && <ArrowLeftRight className="w-4 h-4" />}
                    </div>

                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {tx.title}
                      </div>
                      <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span>{formatDateByLang(tx.transaction_date, lang)}</span>
                        <span>·</span>
                        <span>{tx.category}</span>
                        {tx.bank_account_title && (
                          <>
                            <span>·</span>
                            <span>{tx.bank_name}</span>
                          </>
                        )}
                        {tx.contact_name && (
                          <>
                            <span>·</span>
                            <span className="text-slate-600 dark:text-slate-300 font-medium">{tx.contact_name}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="text-end font-mono tabular-nums shrink-0 ms-3">
                    <div className={`text-xs font-bold ${
                      isIncome ? 'text-emerald-600 dark:text-emerald-400' :
                      isExpense ? 'text-rose-600 dark:text-rose-400' :
                      isReceivable ? (isPending ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400') :
                      isLoan ? 'text-amber-600 dark:text-amber-400' :
                      isDebt ? 'text-purple-600 dark:text-purple-400' :
                      'text-blue-600 dark:text-blue-400'
                    }`}>
                      {(isIncome || (isReceivable && !isPending)) ? '+' : isExpense ? '-' : ''}
                      {formatCurrency(tx.amount, currencySymbol, true, lang)}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {isIncome ? t('typeIncomeShort') :
                       isExpense ? t('typeExpenseShort') :
                       isReceivable ? `${t('typeReceivableShort')} · ${isPending ? t('statusPending') : t('statusCompleted')}` :
                       isLoan ? t('typeLoanShort') :
                       isDebt ? t('typeDebtShort') : t('typeTransferShort')}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Debt & Loan Overview (1 Col) */}
        <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('debtsLoansTitle')}
                </h3>
                <p className="text-xs text-slate-500">
                  {t('debtsLoansSubtitle')}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onSelectTab('receivables')}
                  className="text-xs text-amber-600 dark:text-amber-400 hover:underline font-medium whitespace-nowrap"
                >
                  {t('navReceivables')}
                </button>
                <span className="text-slate-300 dark:text-slate-700">·</span>
                <button
                  onClick={() => onSelectTab('contacts')}
                  className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-medium whitespace-nowrap"
                >
                  <span>{t('contactsLink')}</span>
                  <ChevronDir className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Debtors (They owe you) */}
            <div className="space-y-3 mb-4">
              <span className="text-[11px] font-semibold text-slate-400 block">
                {t('receivablesFrom')}
              </span>
              {debtors.length === 0 ? (
                <div className="text-xs text-slate-400 py-2">{t('noReceivables')}</div>
              ) : (
                debtors.map(c => (
                  <div
                    key={c.id}
                    onClick={() => onSelectContactForStatement(c)}
                    className="p-2.5 rounded-xl border border-emerald-100 dark:border-emerald-950/40 bg-emerald-50/30 dark:bg-emerald-950/10 flex items-center justify-between cursor-pointer hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors"
                  >
                    <div>
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 block">
                        {c.name}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {c.phone || c.category || t('personLabel')}
                      </span>
                    </div>
                    <div className="text-end font-mono tabular-nums text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      +{formatCurrency(c.receivable_amount, currencySymbol, true, lang)}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Creditors (You owe them) */}
            <div className="space-y-3">
              <span className="text-[11px] font-semibold text-slate-400 block">
                {t('payablesTo')}
              </span>
              {creditors.length === 0 ? (
                <div className="text-xs text-slate-400 py-2">{t('noPayables')}</div>
              ) : (
                creditors.map(c => (
                  <div
                    key={c.id}
                    onClick={() => onSelectContactForStatement(c)}
                    className="p-2.5 rounded-xl border border-purple-100 dark:border-purple-950/40 bg-purple-50/30 dark:bg-purple-950/10 flex items-center justify-between cursor-pointer hover:bg-purple-50 dark:hover:bg-purple-950/30 transition-colors"
                  >
                    <div>
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 block">
                        {c.name}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {c.phone || c.category || t('personLabel')}
                      </span>
                    </div>
                    <div className="text-end font-mono tabular-nums text-xs font-bold text-purple-600 dark:text-purple-400">
                      -{formatCurrency(c.payable_amount, currencySymbol, true, lang)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <button
            onClick={onOpenNewContact}
            className="w-full mt-4 py-2 text-xs font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/40 rounded-xl hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-colors"
          >
            {t('addContactOrDebtor')}
          </button>
        </div>
      </div>
    </div>
  );
};
