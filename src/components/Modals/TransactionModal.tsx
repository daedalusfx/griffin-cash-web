import React, { useState, useEffect } from 'react';
import { Transaction, TransactionType, BankAccount, Contact } from '../../types/finance.ts';
import { X, ArrowDownLeft, ArrowUpRight, HandCoins, Landmark, ArrowLeftRight } from 'lucide-react';
import { formatCurrency, formatPersianDate, localizeCurrencySymbol } from '../../utils/persianDate.ts';
import { formatCurrencyWords, normalizeNumericInput } from '../../utils/numberToWords.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface TransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<Transaction>) => Promise<void>;
  initialData?: Transaction | null;
  accounts: BankAccount[];
  contacts: Contact[];
  currencySymbol?: string;
  defaultType?: TransactionType;
  defaultContactId?: string;
}

const EXPENSE_CATEGORIES = {
  fa: [
    'خوراک و سوپرمارکت',
    'اجاره و مسکن',
    'حمل‌ونقل و بنزین',
    'پزشکی و سلامت',
    'قبوض و شارژ ساختمان',
    'پوشاک و لوازم شخصی',
    'تجهیزات و ابزار کار',
    'تفریح، رستوران و سفر',
    'آموزش و کتاب',
    'تعمیرات خودرو و خانه',
    'بیمه و خدمات مالی',
    'متفرقه'
  ],
  en: [
    'Groceries & Dining',
    'Rent & Housing',
    'Transport & Fuel',
    'Healthcare & Medical',
    'Utilities & Bills',
    'Clothing & Personal',
    'Equipment & Tech',
    'Travel & Leisure',
    'Education & Books',
    'Maintenance',
    'Insurance & Fees',
    'Miscellaneous'
  ]
};

const INCOME_CATEGORIES = {
  fa: [
    'حقوق و دستمزد',
    'پاداش و مزایا',
    'فروش کالا / فریلنسری',
    'سود بانکی و سرمایه',
    'هدیه و کمک هزینه',
    'تسویه طلبکاری',
    'سایر درآمدها'
  ],
  en: [
    'Salary & Wages',
    'Bonus & Benefits',
    'Sales / Freelance',
    'Interest & Investments',
    'Gifts & Grants',
    'Loan Repayment',
    'Other Income'
  ]
};

export const TransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
  accounts,
  contacts,
  currencySymbol = 'تومان',
  defaultType = 'expense',
  defaultContactId = ''
}) => {
  const { lang, t } = useLanguage();
  const [type, setType] = useState<TransactionType>(defaultType);
  const [amountStr, setAmountStr] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [bankAccountId, setBankAccountId] = useState('');
  const [destinationAccountId, setDestinationAccountId] = useState('');
  const [contactId, setContactId] = useState('');
  const [transactionDate, setTransactionDate] = useState('');
  const [trackingCode, setTrackingCode] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setType(initialData.type);
      setAmountStr(Number(initialData.amount || 0).toLocaleString('en-US'));
      setTitle(initialData.title);
      setCategory(initialData.category);
      setBankAccountId(initialData.bank_account_id || '');
      setDestinationAccountId(initialData.destination_account_id || '');
      setContactId(initialData.contact_id || '');
      setTransactionDate(initialData.transaction_date || new Date().toISOString().slice(0, 10));
      setTrackingCode(initialData.tracking_code || '');
      setNotes(initialData.notes || '');
    } else {
      setType(defaultType);
      setAmountStr('');
      setTitle('');
      setCategory(defaultType === 'income' ? INCOME_CATEGORIES[lang][0] : EXPENSE_CATEGORIES[lang][0]);
      setBankAccountId(accounts[0]?.id || '');
      setDestinationAccountId(accounts[1]?.id || '');
      setContactId(defaultContactId || '');
      setTransactionDate(new Date().toISOString().slice(0, 10));
      setTrackingCode('');
      setNotes('');
    }
    setError('');
  }, [initialData, isOpen, defaultType, defaultContactId, accounts, lang]);

  if (!isOpen) return null;

  const rawAmount = parseFloat(amountStr.replace(/,/g, '')) || 0;
  const displayCurrency = localizeCurrencySymbol(currencySymbol, lang);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rawAmount <= 0) {
      setError(t('errInvalidAmount'));
      return;
    }
    if (!title.trim()) {
      setError(t('errTitleRequired'));
      return;
    }
    if (type === 'transfer' && (!bankAccountId || !destinationAccountId || bankAccountId === destinationAccountId)) {
      setError(t('errDifferentAccounts'));
      return;
    }

    try {
      setLoading(true);
      setError('');
      await onSave({
        type,
        amount: rawAmount,
        title: title.trim(),
        category: category || (type === 'transfer' ? t('typeTransferShort') : EXPENSE_CATEGORIES[lang][11]),
        bank_account_id: bankAccountId || undefined,
        destination_account_id: type === 'transfer' ? destinationAccountId : undefined,
        contact_id: contactId || undefined,
        transaction_date: transactionDate,
        tracking_code: trackingCode.trim(),
        notes: notes.trim(),
        status: 'completed'
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Error');
    } finally {
      setLoading(false);
    }
  };

  const handleAmountChange = (val: string) => {
    const clean = normalizeNumericInput(val).replace(/\D/g, '').slice(0, 15);
    if (!clean) {
      setAmountStr('');
      return;
    }
    const num = parseInt(clean, 10);
    setAmountStr(num.toLocaleString('en-US'));
  };

  const typeConfig = [
    { key: 'expense', label: t('typeExpense'), icon: ArrowUpRight },
    { key: 'income', label: t('typeIncome'), icon: ArrowDownLeft },
    { key: 'loan', label: t('typeLoan'), icon: HandCoins },
    { key: 'debt', label: t('typeDebt'), icon: Landmark },
    { key: 'transfer', label: t('typeTransfer'), icon: ArrowLeftRight },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {initialData ? t('editTxTitle') : t('newTxTitle')}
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

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
              {t('txTypeLabel')}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
              {typeConfig.map(tItem => {
                const Icon = tItem.icon;
                const isSelected = type === tItem.key;
                return (
                  <button
                    key={tItem.key}
                    type="button"
                    onClick={() => {
                      setType(tItem.key as TransactionType);
                      if (tItem.key === 'income') setCategory(INCOME_CATEGORIES[lang][0]);
                      else if (tItem.key === 'expense') setCategory(EXPENSE_CATEGORIES[lang][0]);
                      else if (tItem.key === 'loan') setCategory(t('typeLoanShort'));
                      else if (tItem.key === 'debt') setCategory(t('typeDebtShort'));
                      else if (tItem.key === 'transfer') setCategory(t('typeTransferShort'));
                    }}
                    className={`flex flex-col sm:flex-row items-center justify-center gap-1 py-2 px-1 text-xs font-medium rounded-lg transition-all ${
                      isSelected
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs font-bold'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate text-[11px]">{tItem.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t('txAmountLabel', { currency: displayCurrency })} <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                dir="ltr"
                value={amountStr}
                onChange={e => handleAmountChange(e.target.value)}
                placeholder="0"
                className="w-full px-3.5 py-2.5 text-base font-mono font-bold bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
                autoFocus
              />
              <span className="absolute right-3 top-3 text-xs text-slate-400 font-medium">
                {displayCurrency}
              </span>
            </div>
            {rawAmount > 0 && (
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/50 text-[11px]">
                <div className="text-slate-600 dark:text-slate-300">
                  <span className="text-slate-400 dark:text-slate-400 me-1">{t('amountInWords')}</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-400">
                    {formatCurrencyWords(rawAmount, currencySymbol, lang)}
                  </span>
                </div>
                <span className="font-mono font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatCurrency(rawAmount, currencySymbol, true, lang)}
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t('txTitleLabel')} <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder={t('txTitlePlaceholder')}
              className="w-full px-3.5 py-2.5 text-sm bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {type === 'transfer' ? t('sourceAccountLabel') : t('bankAccountLabel')}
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

            {type === 'transfer' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('destAccountLabel')}
                </label>
                <select
                  value={destinationAccountId}
                  onChange={e => setDestinationAccountId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
                >
                  <option value="">{t('selectDestAccount')}</option>
                  {accounts.map(acc => (
                    <option key={acc.id} value={acc.id}>
                      {acc.bank_name} - {acc.account_title}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  {t('counterpartyLabel')}
                </label>
                <select
                  value={contactId}
                  onChange={e => setContactId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
                >
                  <option value="">{t('noContactSelected')}</option>
                  {contacts.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.type === 'merchant' ? t('merchantLabel') : t('personLabel')})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('categoryLabel')}
              </label>
              <input
                type="text"
                list="category-suggestions"
                value={category}
                onChange={e => setCategory(e.target.value)}
                placeholder={t('categoryPlaceholder')}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
              />
              <datalist id="category-suggestions">
                {(type === 'income' ? INCOME_CATEGORIES[lang] : EXPENSE_CATEGORIES[lang]).map(cat => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('txDateLabel')}
              </label>
              <input
                type="date"
                value={transactionDate}
                onChange={e => setTransactionDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100 font-mono"
              />
              {lang === 'fa' && (
                <p className="text-[10px] text-slate-400 mt-1">
                  {t('jalaliEquivalent')} {formatPersianDate(transactionDate, { showMonthName: true })}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                {t('notesLabel')}
              </label>
              <input
                type="text"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder={t('notesPlaceholder')}
                className="w-full px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 text-slate-900 dark:text-slate-100"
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
              className="px-5 py-2 text-xs font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl transition-colors shadow-xs"
            >
              {loading ? t('submittingTx') : initialData ? t('updateTxAction') : t('saveTxAction')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
