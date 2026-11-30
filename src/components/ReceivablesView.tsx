import React, { useMemo, useState } from 'react';
import { BankAccount, Contact, Transaction, Workspace } from '../types/finance.ts';
import {
  Clock,
  CheckCircle2,
  Plus,
  Search,
  Edit2,
  Trash2,
  RotateCcw,
  User,
  Building2,
  Landmark
} from 'lucide-react';
import { formatCurrency, formatDateByLang, localizeCurrencySymbol } from '../utils/persianDate.ts';
import { formatCurrencyWords } from '../utils/numberToWords.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';

interface ReceivablesViewProps {
  workspace: Workspace;
  transactions: Transaction[];
  accounts: BankAccount[];
  contacts: Contact[];
  currencySymbol?: string;
  onOpenNewReceivable: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => Promise<void>;
  onMarkAsDeposited: (tx: Transaction) => void;
  onMarkAsUnpaid: (tx: Transaction) => Promise<void>;
}

export const ReceivablesView: React.FC<ReceivablesViewProps> = ({
  workspace,
  transactions,
  contacts,
  currencySymbol = 'تومان',
  onOpenNewReceivable,
  onEditTransaction,
  onDeleteTransaction,
  onMarkAsDeposited,
  onMarkAsUnpaid
}) => {
  const { lang, t } = useLanguage();
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('pending');
  const [selectedContact, setSelectedContact] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const receivables = useMemo(
    () => transactions.filter(tx => tx.type === 'receivable'),
    [transactions]
  );

  const pendingItems = useMemo(
    () => receivables.filter(tx => tx.status === 'pending'),
    [receivables]
  );

  const settledItems = useMemo(
    () => receivables.filter(tx => tx.status === 'completed' || tx.status === 'cleared'),
    [receivables]
  );

  const pendingTotal = useMemo(
    () => pendingItems.reduce((sum, tx) => sum + (tx.amount || 0), 0),
    [pendingItems]
  );

  const settledTotal = useMemo(
    () => settledItems.reduce((sum, tx) => sum + (tx.amount || 0), 0),
    [settledItems]
  );

  const filtered = useMemo(() => {
    return receivables.filter(tx => {
      if (statusFilter === 'pending' && tx.status !== 'pending') return false;
      if (statusFilter === 'completed' && tx.status === 'pending') return false;
      if (selectedContact !== 'all' && tx.contact_id !== selectedContact) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const inTitle = tx.title.toLowerCase().includes(q);
        const inCat = tx.category.toLowerCase().includes(q);
        const inNotes = (tx.notes || '').toLowerCase().includes(q);
        const inContact = (tx.contact_name || '').toLowerCase().includes(q);
        if (!inTitle && !inCat && !inNotes && !inContact) return false;
      }
      return true;
    });
  }, [receivables, statusFilter, selectedContact, search]);

  const handleRevert = async (tx: Transaction) => {
    try {
      setBusyId(tx.id);
      await onMarkAsUnpaid(tx);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm(t('confirmDeleteTx'))) {
      try {
        setBusyId(id);
        await onDeleteTransaction(id);
      } finally {
        setBusyId(null);
      }
    }
  };

  const displayCurrency = localizeCurrencySymbol(currencySymbol, lang);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {t('receivablesTitle')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {t('receivablesSubtitle')}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenNewReceivable}
          className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-colors shadow-xs whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>{t('addReceivableBtn')}</span>
        </button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/40 dark:bg-amber-950/15 shadow-xs">
          <div className="flex items-center justify-between text-xs text-amber-700 dark:text-amber-400 mb-1.5">
            <span className="font-semibold">{t('pendingReceivablesTotal')}</span>
            <Clock className="w-4 h-4 shrink-0" />
          </div>
          <div className="text-lg font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
            {formatCurrency(pendingTotal, currencySymbol, true, lang)}
          </div>
          <div className="text-[11px] text-amber-700 dark:text-amber-400 mt-1">
            {formatCurrencyWords(pendingTotal, currencySymbol, lang)}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/15 shadow-xs">
          <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 mb-1.5">
            <span className="font-semibold">{t('settledReceivablesTotal')}</span>
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          </div>
          <div className="text-lg font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
            {formatCurrency(settledTotal, currencySymbol, true, lang)}
          </div>
          <div className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-1">
            {formatCurrencyWords(settledTotal, currencySymbol, lang)}
          </div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-1.5">
            <span className="font-semibold">{t('pendingReceivablesCountLabel')}</span>
            <Landmark className="w-4 h-4 text-slate-400 shrink-0" />
          </div>
          <div className="text-lg font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
            {pendingItems.length}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">
            {workspace.name}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('pending')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              statusFilter === 'pending'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t('statusPending')} ({pendingItems.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('completed')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              statusFilter === 'completed'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t('statusCompleted')} ({settledItems.length})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
              statusFilter === 'all'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {t('statusAll')} ({receivables.length})
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <select
              value={selectedContact}
              onChange={e => setSelectedContact(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 text-slate-900 dark:text-slate-100"
            >
              <option value="all">{t('allContactsOption')}</option>
              {contacts.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type === 'merchant' ? t('merchantLabel') : t('personLabel')})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Receivables List */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <Clock className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {t('noReceivablesFound')}
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-md mx-auto">
              {t('noReceivablesHint')}
            </p>
            <button
              onClick={onOpenNewReceivable}
              className="mt-4 px-4 py-2 text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 rounded-lg hover:bg-amber-100 transition-colors"
            >
              {t('addReceivableBtn')}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50 text-[11px] text-slate-500 font-semibold">
                  <th className="py-3 px-4 text-start">{t('colStatus')}</th>
                  <th className="py-3 px-4 text-start">{t('colTitle')}</th>
                  <th className="py-3 px-4 text-start">{t('colContact')}</th>
                  <th className="py-3 px-4 text-start">{t('colAccount')}</th>
                  <th className="py-3 px-4 text-start">{t('colDate')}</th>
                  <th className="py-3 px-4 text-end">{t('colAmount')} ({displayCurrency})</th>
                  <th className="py-3 px-4 text-center">{t('colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {filtered.map(tx => {
                  const isPending = tx.status === 'pending';
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isPending ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 text-[11px] font-semibold">
                            <Clock className="w-3 h-3" />
                            <span>{t('statusPending')}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>{t('statusCompleted')}</span>
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {tx.title}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {tx.category}
                          {tx.tracking_code && ` · ${t('trackingPrefix')} ${tx.tracking_code}`}
                        </div>
                        {tx.notes && (
                          <div className="text-[10px] text-slate-400 truncate max-w-xs mt-0.5">
                            {tx.notes}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {tx.contact_name ? (
                          <div className="flex items-center gap-1.5">
                            {tx.contact_type === 'merchant' ? (
                              <Building2 className="w-3.5 h-3.5 text-slate-400" />
                            ) : (
                              <User className="w-3.5 h-3.5 text-slate-400" />
                            )}
                            <span className="font-medium">{tx.contact_name}</span>
                          </div>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-600">—</span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                        {tx.bank_account_title || '—'}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap font-mono text-slate-500 tabular-nums">
                        {formatDateByLang(tx.transaction_date, lang)}
                      </td>

                      <td
                        className="py-3.5 px-4 whitespace-nowrap text-end"
                        title={formatCurrencyWords(tx.amount, currencySymbol, lang)}
                      >
                        <div className={`font-mono tabular-nums font-bold ${
                          isPending
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }`}>
                          {formatCurrency(tx.amount, currencySymbol, false, lang)}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          {formatCurrencyWords(tx.amount, currencySymbol, lang)}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {isPending ? (
                            <button
                              type="button"
                              onClick={() => onMarkAsDeposited(tx)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-xs"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{t('markAsDeposited')}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === tx.id}
                              onClick={() => handleRevert(tx)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/40 transition-colors disabled:opacity-50"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{t('markAsUnpaid')}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onEditTransaction(tx)}
                            className="p-1.5 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                            title={t('editLabel')}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={busyId === tx.id}
                            onClick={() => handleDelete(tx.id)}
                            className="p-1.5 rounded text-slate-400 hover:text-rose-600 transition-colors disabled:opacity-50"
                            title={t('deleteLabel')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
