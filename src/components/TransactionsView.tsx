import React, { useState, useMemo } from 'react';
import { Transaction, BankAccount, Contact, Workspace } from '../types/finance.ts';
import {
  Search,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  HandCoins,
  Landmark,
  ArrowLeftRight,
  Trash2,
  Edit2,
  FileText,
  Download,
  Upload,
  FileSpreadsheet,
  Clock,
  CheckCircle2
} from 'lucide-react';
import { formatCurrency, formatDateByLang, localizeCurrencySymbol } from '../utils/persianDate.ts';
import { formatCurrencyWords } from '../utils/numberToWords.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { exportTransactions } from '../utils/exportImport.ts';

interface TransactionsViewProps {
  workspace: Workspace;
  transactions: Transaction[];
  accounts: BankAccount[];
  contacts: Contact[];
  currencySymbol?: string;
  onOpenNewTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => Promise<void>;
  onMarkAsDeposited: (tx: Transaction) => void;
  onMarkAsUnpaid: (tx: Transaction) => Promise<void>;
  onOpenImportModal: () => void;
  onExportSuccess: () => void;
}

export const TransactionsView: React.FC<TransactionsViewProps> = ({
  workspace,
  transactions,
  accounts,
  contacts,
  currencySymbol = 'تومان',
  onOpenNewTransaction,
  onEditTransaction,
  onDeleteTransaction,
  onMarkAsDeposited,
  onMarkAsUnpaid,
  onOpenImportModal,
  onExportSuccess
}) => {
  const { lang, t } = useLanguage();
  const [search, setSearch] = useState('');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedAccount, setSelectedAccount] = useState<string>('all');
  const [selectedContact, setSelectedContact] = useState<string>('all');
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Filter client-side
  const filtered = useMemo(() => {
    return transactions.filter(tx => {
      if (selectedType !== 'all' && tx.type !== selectedType) return false;
      if (selectedStatus === 'pending' && tx.status !== 'pending') return false;
      if (selectedStatus === 'completed' && tx.status === 'pending') return false;
      if (selectedAccount !== 'all' && tx.bank_account_id !== selectedAccount && tx.destination_account_id !== selectedAccount) return false;
      if (selectedContact !== 'all' && tx.contact_id !== selectedContact) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const inTitle = tx.title.toLowerCase().includes(q);
        const inCat = tx.category.toLowerCase().includes(q);
        const inNotes = (tx.notes || '').toLowerCase().includes(q);
        const inCode = (tx.tracking_code || '').toLowerCase().includes(q);
        const inContact = (tx.contact_name || '').toLowerCase().includes(q);
        if (!inTitle && !inCat && !inNotes && !inCode && !inContact) return false;
      }
      return true;
    });
  }, [transactions, selectedType, selectedStatus, selectedAccount, selectedContact, search]);

  const handleDelete = async (id: string) => {
    if (window.confirm(t('confirmDeleteTx'))) {
      try {
        setDeletingId(id);
        await onDeleteTransaction(id);
      } finally {
        setDeletingId(null);
      }
    }
  };

  const handleExport = (format: 'csv' | 'xlsx') => {
    exportTransactions(filtered, workspace.name, format, lang);
    onExportSuccess();
  };

  const types = [
    { id: 'all', label: t('typeAll') },
    { id: 'expense', label: t('typeExpense') },
    { id: 'income', label: t('typeIncome') },
    { id: 'receivable', label: t('typeReceivableShort') },
    { id: 'loan', label: t('typeLoan') },
    { id: 'debt', label: t('typeDebt') },
    { id: 'transfer', label: t('typeTransfer') },
  ];

  const displayCurrency = localizeCurrencySymbol(currencySymbol, lang);

  return (
    <div className="space-y-4">
      {/* Header and Action */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
            {t('ledgerTitle')}
          </h2>
          <p className="text-xs text-slate-500">
            {t('ledgerSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenImportModal}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-xl transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-500" />
            <span>{t('importBtn')}</span>
          </button>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => handleExport('csv')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 rounded-xl transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-slate-500" />
            <span>{t('exportCsv')}</span>
          </button>

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() => handleExport('xlsx')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 rounded-xl transition-colors whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
            <span>{t('exportExcel')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenNewTransaction}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors shadow-xs whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{t('newTransactionBtn')}</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-3">
        {/* Type pills filter (Interactive controls) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {types.map(tItem => (
            <button
              key={tItem.id}
              onClick={() => setSelectedType(tItem.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
                selectedType === tItem.id
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tItem.label}
            </button>
          ))}
        </div>

        {/* Input filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute start-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full ps-9 pe-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <select
              value={selectedStatus}
              onChange={e => setSelectedStatus(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
            >
              <option value="all">{t('statusAll')}</option>
              <option value="pending">{t('statusPending')}</option>
              <option value="completed">{t('statusCompleted')}</option>
            </select>
          </div>

          <div>
            <select
              value={selectedAccount}
              onChange={e => setSelectedAccount(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
            >
              <option value="all">{t('allAccountsOption')}</option>
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>
                  {acc.bank_name} - {acc.account_title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={selectedContact}
              onChange={e => setSelectedContact(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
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

      {/* Ledger Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">{t('noTransactionsFound')}</h3>
            <p className="text-xs text-slate-400 mt-1">{t('noTransactionsHint')}</p>
            <button
              onClick={onOpenNewTransaction}
              className="mt-4 px-4 py-2 text-xs font-medium text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 rounded-lg hover:bg-emerald-100 transition-colors"
            >
              {t('logFirstTransaction')}
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50 text-[11px] text-slate-500 font-semibold">
                  <th className="py-3 px-4 text-start">{t('colType')}</th>
                  <th className="py-3 px-4 text-start">{t('colTitle')}</th>
                  <th className="py-3 px-4 text-start">{t('colCategory')}</th>
                  <th className="py-3 px-4 text-start">{t('colAccount')}</th>
                  <th className="py-3 px-4 text-start">{t('colContact')}</th>
                  <th className="py-3 px-4 text-start">{t('colDate')}</th>
                  <th className="py-3 px-4 text-end">{t('colAmount')} ({displayCurrency})</th>
                  <th className="py-3 px-4 text-center">{t('colActions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {filtered.map(tx => {
                  const isIncome = tx.type === 'income';
                  const isExpense = tx.type === 'expense';
                  const isReceivable = tx.type === 'receivable';
                  const isLoan = tx.type === 'loan';
                  const isDebt = tx.type === 'debt';
                  const isTransfer = tx.type === 'transfer';
                  const isPending = tx.status === 'pending';

                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Type icon & label */}
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className={`p-1.5 rounded-lg ${
                            isIncome ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40' :
                            isExpense ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/40' :
                            isReceivable ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/40' :
                            isLoan ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/40' :
                            isDebt ? 'bg-purple-50 text-purple-600 dark:bg-purple-950/40' :
                            'bg-blue-50 text-blue-600 dark:bg-blue-950/40'
                          }`}>
                            {isIncome && <ArrowDownLeft className="w-3.5 h-3.5" />}
                            {isExpense && <ArrowUpRight className="w-3.5 h-3.5" />}
                            {isReceivable && <Clock className="w-3.5 h-3.5" />}
                            {isLoan && <HandCoins className="w-3.5 h-3.5" />}
                            {isDebt && <Landmark className="w-3.5 h-3.5" />}
                            {isTransfer && <ArrowLeftRight className="w-3.5 h-3.5" />}
                          </span>
                          <div>
                            <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 block">
                              {isIncome ? t('typeIncomeShort') :
                               isExpense ? t('typeExpenseShort') :
                               isReceivable ? t('typeReceivableShort') :
                               isLoan ? t('typeLoanShort') :
                               isDebt ? t('typeDebtShort') : t('typeTransferShort')}
                            </span>
                            {isReceivable && (
                              <button
                                type="button"
                                onClick={() => (isPending ? onMarkAsDeposited(tx) : onMarkAsUnpaid(tx))}
                                className={`mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded transition-colors ${
                                  isPending
                                    ? 'bg-amber-100 text-amber-800 hover:bg-emerald-100 hover:text-emerald-800 dark:bg-amber-950/60 dark:text-amber-300'
                                    : 'bg-emerald-100 text-emerald-800 hover:bg-amber-100 hover:text-amber-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                }`}
                                title={isPending ? t('markAsDeposited') : t('markAsUnpaid')}
                              >
                                {isPending ? <Clock className="w-2.5 h-2.5" /> : <CheckCircle2 className="w-2.5 h-2.5" />}
                                <span>{isPending ? t('statusPending') : t('statusCompleted')}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Title & Tracking code */}
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          {tx.title}
                        </div>
                        {tx.tracking_code && (
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                            {t('trackingPrefix')} {tx.tracking_code}
                          </div>
                        )}
                        {tx.notes && (
                          <div className="text-[10px] text-slate-400 truncate max-w-xs">
                            {tx.notes}
                          </div>
                        )}
                      </td>

                      {/* Category */}
                      <td className="py-3 px-4 whitespace-nowrap text-slate-600 dark:text-slate-400">
                        {tx.category}
                      </td>

                      {/* Account */}
                      <td className="py-3 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {isTransfer ? (
                          <span className="text-[11px] font-mono">
                            {tx.bank_account_title} ← {tx.destination_account_title}
                          </span>
                        ) : (
                          tx.bank_account_title || '—'
                        )}
                      </td>

                      {/* Contact */}
                      <td className="py-3 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {tx.contact_name ? (
                          <span className="font-medium">{tx.contact_name}</span>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-600">—</span>
                        )}
                      </td>

                      {/* Date */}
                      <td className="py-3 px-4 whitespace-nowrap font-mono text-slate-500 tabular-nums">
                        {formatDateByLang(tx.transaction_date, lang)}
                      </td>

                      {/* Amount */}
                      <td
                        className="py-3 px-4 whitespace-nowrap text-end font-mono tabular-nums font-bold"
                        title={formatCurrencyWords(tx.amount, currencySymbol, lang)}
                      >
                        <span className={
                          isIncome ? 'text-emerald-600 dark:text-emerald-400' :
                          isExpense ? 'text-rose-600 dark:text-rose-400' :
                          isReceivable ? (isPending ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400') :
                          isLoan ? 'text-amber-600 dark:text-amber-400' :
                          isDebt ? 'text-purple-600 dark:text-purple-400' :
                          'text-blue-600 dark:text-blue-400'
                        }>
                          {(isIncome || (isReceivable && !isPending)) ? '+' : isExpense ? '-' : ''}
                          {formatCurrency(tx.amount, currencySymbol, false, lang)}
                        </span>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 whitespace-nowrap text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => onEditTransaction(tx)}
                            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
                            title={t('editLabel')}
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            disabled={deletingId === tx.id}
                            onClick={() => handleDelete(tx.id)}
                            className="p-1 rounded text-slate-400 hover:text-rose-600 transition-colors disabled:opacity-50"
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
