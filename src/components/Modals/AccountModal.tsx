import React, { useState, useEffect } from 'react';
import { BankAccount } from '../../types/finance.ts';
import { X, Check } from 'lucide-react';
import { formatCardNumber, formatCurrency, localizeCurrencySymbol } from '../../utils/persianDate.ts';
import { formatCurrencyWords, normalizeNumericInput } from '../../utils/numberToWords.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface AccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<BankAccount>) => Promise<void>;
  initialData?: BankAccount | null;
  currencySymbol?: string;
}

const COMMON_BANKS = {
  fa: [
    'بانک سامان',
    'بلو بانک (سامان)',
    'بانک ملی',
    'بانک ملت',
    'بانک پاسارگاد',
    'بانک تجارت',
    'بانک صادرات',
    'بانک رسالت',
    'بانک پارسیان',
    'بانک سپه',
    'بانک آینده',
    'کیف پول نقدی'
  ],
  en: [
    'Saman Bank',
    'Blu Bank',
    'Melli Bank',
    'Mellat Bank',
    'Pasargad Bank',
    'Tejarat Bank',
    'Chase Bank',
    'Wise / Revolut',
    'Cash Wallet'
  ]
};

const ACCOUNT_COLORS = [
  '#0284c7', '#06b6d4', '#eab308', '#ef4444',
  '#6366f1', '#10b981', '#8b5cf6', '#334155'
];

export const AccountModal: React.FC<AccountModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  currencySymbol = 'تومان'
}) => {
  const { lang, t } = useLanguage();
  const [bankName, setBankName] = useState(COMMON_BANKS[lang][0]);
  const [accountTitle, setAccountTitle] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [iban, setIban] = useState('');
  const [holderName, setHolderName] = useState('');
  const [initialBalanceStr, setInitialBalanceStr] = useState('0');
  const [color, setColor] = useState(ACCOUNT_COLORS[0]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setBankName(initialData.bank_name);
      setAccountTitle(initialData.account_title);
      setCardNumber(initialData.card_number || '');
      setAccountNumber(initialData.account_number || '');
      setIban(initialData.iban || '');
      setHolderName(initialData.holder_name || '');
      setInitialBalanceStr(Number(initialData.initial_balance || 0).toLocaleString('en-US'));
      setColor(initialData.color || ACCOUNT_COLORS[0]);
    } else {
      setBankName(COMMON_BANKS[lang][0]);
      setAccountTitle('');
      setCardNumber('');
      setAccountNumber('');
      setIban('');
      setHolderName('');
      setInitialBalanceStr('0');
      setColor(ACCOUNT_COLORS[0]);
    }
    setError('');
  }, [initialData, isOpen, lang]);

  if (!isOpen) return null;

  const rawBalance = parseFloat(initialBalanceStr.replace(/,/g, '')) || 0;
  const displayCurrency = localizeCurrencySymbol(currencySymbol, lang);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankName.trim() || !accountTitle.trim()) {
      setError(t('errBankAccountRequired'));
      return;
    }

    try {
      setLoading(true);
      setError('');
      await onSave({
        bank_name: bankName.trim(),
        account_title: accountTitle.trim(),
        card_number: cardNumber.replace(/\D/g, ''),
        account_number: accountNumber.trim(),
        iban: iban.trim().toUpperCase(),
        holder_name: holderName.trim(),
        initial_balance: rawBalance,
        color
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  const handleCardNumberChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 16);
    setCardNumber(clean);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {initialData ? t('editAccountTitle') : t('newAccountTitle')}
          </h3>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 text-xs text-rose-600 bg-rose-50 dark:bg-rose-950/40 rounded-lg">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('bankNameLabel')} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                list="bank-suggestions"
                value={bankName}
                onChange={e => setBankName(e.target.value)}
                placeholder={t('bankNamePlaceholder')}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
              />
              <datalist id="bank-suggestions">
                {COMMON_BANKS[lang].map(b => (
                  <option key={b} value={b} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('accountTitleLabel')} <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={accountTitle}
                onChange={e => setAccountTitle(e.target.value)}
                placeholder={t('accountTitlePlaceholder')}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('cardNumberLabel')}
              </label>
              <input
                type="text"
                dir="ltr"
                value={formatCardNumber(cardNumber)}
                onChange={e => handleCardNumberChange(e.target.value)}
                placeholder="XXXX - XXXX - XXXX - XXXX"
                maxLength={25}
                className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('accountNumberLabel')}
              </label>
              <input
                type="text"
                dir="ltr"
                value={accountNumber}
                onChange={e => setAccountNumber(e.target.value)}
                placeholder="8201-123456-1"
                className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('ibanLabel')}
              </label>
              <input
                type="text"
                dir="ltr"
                value={iban}
                onChange={e => setIban(e.target.value)}
                placeholder="IR120560000000000000000000"
                className="w-full px-3.5 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('holderNameLabel')}
              </label>
              <input
                type="text"
                value={holderName}
                onChange={e => setHolderName(e.target.value)}
                placeholder={t('holderNamePlaceholder')}
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t('initialBalanceLabel', { currency: displayCurrency })}
            </label>
            <input
              type="text"
              dir="ltr"
              value={initialBalanceStr}
              onChange={e => {
                const clean = normalizeNumericInput(e.target.value).replace(/\D/g, '').slice(0, 15);
                setInitialBalanceStr(clean ? parseInt(clean, 10).toLocaleString('en-US') : '');
              }}
              placeholder="0"
              className="w-full px-3.5 py-2 text-sm font-mono font-bold bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
            />
            {rawBalance > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/50 text-[11px]">
                <div className="text-slate-600 dark:text-slate-300">
                  <span className="text-slate-400 dark:text-slate-400 me-1">{t('amountInWords')}</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {formatCurrencyWords(rawBalance, currencySymbol, lang)}
                  </span>
                </div>
                <span className="font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatCurrency(rawBalance, currencySymbol, true, lang)}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              {t('cardThemeColor')}
            </label>
            <div className="flex items-center gap-2">
              {ACCOUNT_COLORS.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className="w-7 h-7 rounded-full flex items-center justify-center transition-transform hover:scale-110"
                  style={{ backgroundColor: c }}
                >
                  {color === c && <Check className="w-4 h-4 text-white" />}
                </button>
              ))}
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
              className="px-5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl transition-colors shadow-xs"
            >
              {loading ? t('saving') : initialData ? t('updateAccountAction') : t('addAccountAction')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
