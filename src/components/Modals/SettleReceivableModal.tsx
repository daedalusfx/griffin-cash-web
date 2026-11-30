import React, { useState, useEffect } from 'react';
import { BankAccount, Transaction } from '../../types/finance.ts';
import { X, CheckCircle2 } from 'lucide-react';
import { formatCurrency, formatPersianDate } from '../../utils/persianDate.ts';
import { formatCurrencyWords } from '../../utils/numberToWords.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface SettleReceivableModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: Transaction | null;
  accounts: BankAccount[];
  currencySymbol?: string;
  onConfirm: (txId: string, payload: { status: 'completed'; bank_account_id?: string; transaction_date?: string; tracking_code?: string }) => Promise<void>;
}

export const SettleReceivableModal: React.FC<SettleReceivableModalProps> = ({
  isOpen,
  onClose,
  transaction,
  accounts,
  currencySymbol = 'تومان',
  onConfirm
}) => {
  const { lang, t } = useLanguage();
  const [bankAccountId, setBankAccountId] = useState('');
  const [depositDate, setDepositDate] = useState('');
  const [trackingCode, setTrackingCode] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (transaction) {
      setBankAccountId(transaction.bank_account_id || accounts[0]?.id || '');
      setDepositDate(new Date().toISOString().slice(0, 10));
      setTrackingCode(transaction.tracking_code || '');
    }
  }, [transaction, accounts, isOpen]);

  if (!isOpen || !transaction) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      await onConfirm(transaction.id, {
        status: 'completed',
        bank_account_id: bankAccountId || undefined,
        transaction_date: depositDate || transaction.transaction_date,
        tracking_code: trackingCode.trim()
      });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {t('settleModalTitle')}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {t('settleModalDesc')}
          </p>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700/70 space-y-1">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {transaction.title}
            </div>
            {transaction.contact_name && (
              <div className="text-[11px] text-slate-500">
                {t('colContact')}: {transaction.contact_name}
              </div>
            )}
            <div className="text-base font-bold font-mono text-emerald-600 dark:text-emerald-400 tabular-nums pt-1">
              {formatCurrency(transaction.amount, currencySymbol, true, lang)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {formatCurrencyWords(transaction.amount, currencySymbol, lang)}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t('bankAccountLabel')}
            </label>
            <select
              value={bankAccountId}
              onChange={e => setBankAccountId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
            >
              <option value="">{t('noAccountSelected')}</option>
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>
                  {acc.bank_name} - {acc.account_title} ({formatCurrency(acc.current_balance, currencySymbol, true, lang)})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('depositDateLabel')}
              </label>
              <input
                type="date"
                value={depositDate}
                onChange={e => setDepositDate(e.target.value)}
                className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
              />
              {lang === 'fa' && depositDate && (
                <p className="text-[10px] text-slate-400 mt-1">
                  {t('jalaliEquivalent')} {formatPersianDate(depositDate, { showMonthName: true })}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('trackingCodeLabel')}
              </label>
              <input
                type="text"
                value={trackingCode}
                onChange={e => setTrackingCode(e.target.value)}
                placeholder={t('trackingCodePlaceholder')}
                className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              {t('cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl transition-colors shadow-xs"
            >
              {loading ? t('saving') : t('confirmDepositBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
