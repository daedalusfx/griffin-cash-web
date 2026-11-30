import * as XLSX from 'xlsx';
import {
  Transaction,
  TransactionType,
  MonthlyReportItem,
  YearlyReportItem,
  WeeklyReportItem,
  CategorySummary,
  BankAccount,
  Workspace
} from '../types/finance.ts';
import { formatPersianDate } from './persianDate.ts';
import { Language } from '../i18n/translations.ts';

export type ExportFormat = 'csv' | 'xlsx';

function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '_').replace(/^_+|_+$/g, '') || 'export';
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function rowsToCsvWithBom(rows: Record<string, any>[]): string {
  if (!rows.length) return '';
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: any) => {
    const s = val === null || val === undefined ? '' : String(val);
    if (s.includes('"') || s.includes(',') || s.includes('\n') || s.includes('\r')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map(r => headers.map(h => escapeCell(r[h])).join(','))
  ];
  return '\uFEFF' + lines.join('\r\n');
}

function saveSheet(rows: Record<string, any>[], sheetName: string, filenameBase: string, format: ExportFormat) {
  if (format === 'csv') {
    const csv = rowsToCsvWithBom(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    downloadBlob(blob, `${filenameBase}.csv`);
  } else {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
    XLSX.writeFile(wb, `${filenameBase}.xlsx`);
  }
}

const TX_TYPE_LABELS: Record<Language, Record<TransactionType, string>> = {
  fa: {
    income: 'واریز',
    expense: 'پرداخت',
    loan: 'قرض (طلب)',
    debt: 'بدهی (قرض)',
    transfer: 'انتقال',
    receivable: 'معوقات (کارکرد)'
  },
  en: {
    income: 'Income',
    expense: 'Expense',
    loan: 'Loan Given',
    debt: 'Debt Taken',
    transfer: 'Transfer',
    receivable: 'Receivable (Due)'
  }
};

function mapTransactionsToRows(transactions: Transaction[], lang: Language) {
  return transactions.map(tx => {
    if (lang === 'fa') {
      return {
        تاریخ: tx.transaction_date,
        'تاریخ شمسی': formatPersianDate(tx.transaction_date),
        نوع: TX_TYPE_LABELS.fa[tx.type] || tx.type,
        عنوان: tx.title,
        مبلغ: tx.amount,
        دسته‌بندی: tx.category,
        'حساب بانکی': tx.bank_account_title || '',
        'حساب مقصد': tx.destination_account_title || '',
        مخاطب: tx.contact_name || '',
        'کد پیگیری': tx.tracking_code || '',
        توضیحات: tx.notes || '',
        وضعیت: tx.status || 'completed'
      };
    }
    return {
      Date: tx.transaction_date,
      Type: TX_TYPE_LABELS.en[tx.type] || tx.type,
      Title: tx.title,
      Amount: tx.amount,
      Category: tx.category,
      'Bank Account': tx.bank_account_title || '',
      'Destination Account': tx.destination_account_title || '',
      Contact: tx.contact_name || '',
      'Tracking Code': tx.tracking_code || '',
      Notes: tx.notes || '',
      Status: tx.status || 'completed'
    };
  });
}

export function exportTransactions(
  transactions: Transaction[],
  workspaceName: string,
  format: ExportFormat,
  lang: Language
) {
  const rows = mapTransactionsToRows(transactions, lang);
  const dateTag = new Date().toISOString().slice(0, 10);
  const filename = `${sanitizeFilename(workspaceName)}_transactions_${dateTag}`;
  saveSheet(rows, 'Transactions', filename, format);
}

export function exportMonthlyReport(
  data: MonthlyReportItem[],
  workspaceName: string,
  format: ExportFormat,
  lang: Language
) {
  const rows = data.map(m =>
    lang === 'fa'
      ? {
          ماه: m.key,
          درآمد: m.income,
          مخارج: m.expense,
          'تراز خالص': m.net,
          'نقدینگی تجمعی': m.cumulative_balance,
          'تعداد تراکنش': m.transaction_count
        }
      : {
          Month: m.key,
          Income: m.income,
          Expense: m.expense,
          'Net Cashflow': m.net,
          'Cumulative Net': m.cumulative_balance,
          Transactions: m.transaction_count
        }
  );
  const filename = `${sanitizeFilename(workspaceName)}_monthly_report_${new Date().toISOString().slice(0, 10)}`;
  saveSheet(rows, 'Monthly Report', filename, format);
}

export function exportYearlyReport(
  data: YearlyReportItem[],
  workspaceName: string,
  format: ExportFormat,
  lang: Language
) {
  const rows = data.map(y =>
    lang === 'fa'
      ? {
          سال: y.year,
          'کل درآمد': y.income,
          'کل مخارج': y.expense,
          'تراز خالص': y.net,
          'قرض داده‌شده': y.loan_given,
          'قرض گرفته‌شده': y.debt_taken
        }
      : {
          Year: y.year,
          Income: y.income,
          Expense: y.expense,
          'Net Cashflow': y.net,
          'Loans Given': y.loan_given,
          'Debts Taken': y.debt_taken
        }
  );
  const filename = `${sanitizeFilename(workspaceName)}_yearly_report_${new Date().toISOString().slice(0, 10)}`;
  saveSheet(rows, 'Yearly Report', filename, format);
}

export function exportWeeklyReport(
  data: WeeklyReportItem[],
  workspaceName: string,
  format: ExportFormat,
  lang: Language
) {
  const rows = data.map(w =>
    lang === 'fa'
      ? {
          هفته: w.week_label,
          'از تاریخ': w.start_date,
          'تا تاریخ': w.end_date,
          درآمد: w.income,
          مخارج: w.expense,
          'تراز خالص': w.net,
          'میانگین هزینه روزانه': w.daily_average
        }
      : {
          Week: w.week_index === 0 ? 'Current Week' : `${(w.week_index || 0) + 1} Weeks Ago`,
          'Start Date': w.start_date,
          'End Date': w.end_date,
          Income: w.income,
          Expense: w.expense,
          'Net Cashflow': w.net,
          'Daily Avg Expense': w.daily_average
        }
  );
  const filename = `${sanitizeFilename(workspaceName)}_weekly_report_${new Date().toISOString().slice(0, 10)}`;
  saveSheet(rows, 'Weekly Report', filename, format);
}

export function exportCategoriesReport(
  categoriesReport: { expenses: CategorySummary[]; incomes: CategorySummary[] },
  workspaceName: string,
  format: ExportFormat,
  lang: Language
) {
  const combined = [...categoriesReport.expenses, ...categoriesReport.incomes];
  const rows = combined.map(c =>
    lang === 'fa'
      ? {
          نوع: c.type === 'expense' ? 'هزینه' : 'درآمد',
          دسته‌بندی: c.category,
          مبلغ: c.amount,
          'درصد سهم': `${c.percentage}%`,
          'تعداد تراکنش': c.count
        }
      : {
          Type: c.type === 'expense' ? 'Expense' : 'Income',
          Category: c.category,
          Amount: c.amount,
          Share: `${c.percentage}%`,
          Count: c.count
        }
  );
  const filename = `${sanitizeFilename(workspaceName)}_categories_report_${new Date().toISOString().slice(0, 10)}`;
  saveSheet(rows, 'Categories', filename, format);
}

export function exportFullFinancialWorkbook(params: {
  workspace: Workspace;
  workspaces: Workspace[];
  accounts: BankAccount[];
  transactions: Transaction[];
  monthlyReport: MonthlyReportItem[];
  yearlyReport: YearlyReportItem[];
  weeklyReport: WeeklyReportItem[];
  categoriesReport: { expenses: CategorySummary[]; incomes: CategorySummary[] };
  lang: Language;
}) {
  const {
    workspace,
    workspaces,
    accounts,
    transactions,
    monthlyReport,
    yearlyReport,
    weeklyReport,
    categoriesReport,
    lang
  } = params;

  const wb = XLSX.utils.book_new();

  // 1. Transactions
  const txRows = mapTransactionsToRows(transactions, lang);
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(txRows), 'Transactions');

  // 2. Bank Accounts
  const accRows = accounts.map(a =>
    lang === 'fa'
      ? {
          بانک: a.bank_name,
          'عنوان حساب': a.account_title,
          'شماره کارت': a.card_number || '',
          'شماره حساب': a.account_number || '',
          شبا: a.iban || '',
          'موجودی اولیه': a.initial_balance,
          'موجودی فعلی': a.current_balance,
          'کل ورودی': a.total_inflow || 0,
          'کل خروجی': a.total_outflow || 0
        }
      : {
          Bank: a.bank_name,
          Title: a.account_title,
          'Card Number': a.card_number || '',
          'Account Number': a.account_number || '',
          IBAN: a.iban || '',
          'Initial Balance': a.initial_balance,
          'Current Balance': a.current_balance,
          'Total Inflow': a.total_inflow || 0,
          'Total Outflow': a.total_outflow || 0
        }
  );
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(accRows), 'Accounts');

  // 3. Monthly Report
  const mRows = monthlyReport.map(m => ({
    Month: m.key,
    Income: m.income,
    Expense: m.expense,
    Net: m.net,
    Cumulative: m.cumulative_balance,
    Transactions: m.transaction_count
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(mRows), 'Monthly');

  // 4. Yearly Report
  const yRows = yearlyReport.map(y => ({
    Year: y.year,
    Income: y.income,
    Expense: y.expense,
    Net: y.net,
    Loans_Given: y.loan_given,
    Debts_Taken: y.debt_taken
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(yRows), 'Yearly');

  // 5. Weekly Report
  const wRows = weeklyReport.map(w => ({
    Week: w.week_label,
    Start: w.start_date,
    End: w.end_date,
    Income: w.income,
    Expense: w.expense,
    Net: w.net,
    Daily_Avg: w.daily_average
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(wRows), 'Weekly');

  // 6. Categories
  const cRows = [...categoriesReport.expenses, ...categoriesReport.incomes].map(c => ({
    Type: c.type,
    Category: c.category,
    Amount: c.amount,
    Percentage: `${c.percentage}%`,
    Count: c.count
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(cRows), 'Categories');

  // 7. Workspaces Balances
  const wsRows = workspaces.map(w => ({
    Workspace: w.name,
    Currency: w.currency_symbol,
    Accounts_Count: w.accounts_count || 0,
    Current_Balance: w.total_balance || 0
  }));
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(wsRows), 'Workspaces');

  const filename = `${sanitizeFilename(workspace.name)}_financial_workbook_${new Date().toISOString().slice(0, 10)}.xlsx`;
  XLSX.writeFile(wb, filename);
}

export function downloadImportTemplate(lang: Language) {
  const sample =
    lang === 'fa'
      ? [
          {
            تاریخ: new Date().toISOString().slice(0, 10),
            نوع: 'پرداخت',
            عنوان: 'خرید فروشگاه نمونه',
            مبلغ: 1500000,
            دسته‌بندی: 'خوراک و سوپرمارکت',
            'حساب بانکی': '',
            'حساب مقصد': '',
            مخاطب: '',
            'کد پیگیری': 'POS-1001',
            توضیحات: 'نمونه ردیف هزینه'
          },
          {
            تاریخ: new Date().toISOString().slice(0, 10),
            نوع: 'واریز',
            عنوان: 'دریافت وجه پروژه',
            مبلغ: 12000000,
            دسته‌بندی: 'فروش کالا / فریلنسری',
            'حساب بانکی': '',
            'حساب مقصد': '',
            مخاطب: '',
            'کد پیگیری': 'TRK-2002',
            توضیحات: 'نمونه ردیف درآمد'
          }
        ]
      : [
          {
            Date: new Date().toISOString().slice(0, 10),
            Type: 'Expense',
            Title: 'Sample Grocery Purchase',
            Amount: 1500000,
            Category: 'Groceries',
            'Bank Account': '',
            'Destination Account': '',
            Contact: '',
            'Tracking Code': 'POS-1001',
            Notes: 'Sample expense row'
          },
          {
            Date: new Date().toISOString().slice(0, 10),
            Type: 'Income',
            Title: 'Project Payment',
            Amount: 12000000,
            Category: 'Freelance',
            'Bank Account': '',
            'Destination Account': '',
            Contact: '',
            'Tracking Code': 'TRK-2002',
            Notes: 'Sample income row'
          }
        ];
  saveSheet(sample, 'Transactions', 'radin_import_template', 'xlsx');
}

// ==========================================
// Import Parsing Helpers (CSV / Excel)
// ==========================================

export interface ParsedImportRow {
  type: TransactionType;
  amount: number;
  title: string;
  category: string;
  bank_account?: string;
  destination_account?: string;
  contact?: string;
  transaction_date: string;
  tracking_code?: string;
  notes?: string;
  status?: string;
  isValid: boolean;
}

function normalizeDigits(str: string): string {
  const persian = '۰۱۲۳۴۵۶۷۸۹';
  const arabic = '٠١٢٣٤٥٦٧٨٩';
  return str
    .replace(/[۰-۹]/g, ch => String(persian.indexOf(ch)))
    .replace(/[٠-٩]/g, ch => String(arabic.indexOf(ch)));
}

function parseAmount(raw: any): number {
  if (typeof raw === 'number') return Math.abs(raw);
  if (!raw) return 0;
  const ascii = normalizeDigits(String(raw)).replace(/[^0-9.-]/g, '');
  const n = parseFloat(ascii);
  return isNaN(n) ? 0 : Math.abs(n);
}

function parseTransactionType(raw: any): TransactionType {
  if (!raw) return 'expense';
  const v = String(raw).trim().toLowerCase();
  if (v === 'receivable' || v.includes('معوق') || v.includes('کارکرد') || v.includes('receivable') || v === 'due') {
    return 'receivable';
  }
  if (v === 'income' || v.includes('واریز') || v.includes('دریافت') || v.includes('درآمد') || v === 'deposit' || v === 'credit') {
    return 'income';
  }
  if (v === 'loan' || v.includes('قرض داد') || v.includes('طلب') || v === 'lending' || v === 'loan given') {
    return 'loan';
  }
  if (v === 'debt' || v.includes('بدهی') || v.includes('قرض گرفت') || v === 'borrowing' || v === 'debt taken') {
    return 'debt';
  }
  if (v === 'transfer' || v.includes('انتقال') || v.includes('جابه')) {
    return 'transfer';
  }
  return 'expense';
}

function parseExcelOrIsoDate(raw: any): string {
  if (!raw) return new Date().toISOString().slice(0, 10);
  if (typeof raw === 'number' && raw > 25000 && raw < 80000) {
    // Excel serial date
    const utcDays = Math.floor(raw - 25569);
    const utcValue = utcDays * 86400;
    const d = new Date(utcValue * 1000);
    if (!isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  }
  if (raw instanceof Date && !isNaN(raw.getTime())) {
    return raw.toISOString().slice(0, 10);
  }
  const s = normalizeDigits(String(raw)).trim();
  const isoMatch = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = isoMatch[2].padStart(2, '0');
    const d = isoMatch[3].padStart(2, '0');
    // If Gregorian year (1900-2100), return directly
    if (y >= 1900 && y <= 2100) {
      return `${y}-${m}-${d}`;
    }
  }
  const parsed = new Date(s);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

function getField(row: Record<string, any>, aliases: string[]): any {
  const keys = Object.keys(row);
  for (const alias of aliases) {
    const exact = keys.find(k => k.trim().toLowerCase() === alias.toLowerCase());
    if (exact !== undefined && row[exact] !== undefined && row[exact] !== '') {
      return row[exact];
    }
  }
  for (const alias of aliases) {
    const partial = keys.find(k => k.trim().toLowerCase().includes(alias.toLowerCase()));
    if (partial !== undefined && row[partial] !== undefined && row[partial] !== '') {
      return row[partial];
    }
  }
  return undefined;
}

export async function parseImportFile(file: File): Promise<ParsedImportRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: true, codepage: 65001 });
  const sheetName =
    workbook.SheetNames.find(n => n.toLowerCase().includes('transaction')) || workbook.SheetNames[0];
  if (!sheetName) return [];

  const sheet = workbook.Sheets[sheetName];
  const rawRows = XLSX.utils.sheet_to_json<Record<string, any>>(sheet, { defval: '' });

  return rawRows.map(row => {
    const titleVal = getField(row, ['Title', 'عنوان', 'شرح', 'title', 'description', 'name']);
    const amountVal = getField(row, ['Amount', 'مبلغ', 'amount', 'value', 'price']);
    const typeVal = getField(row, ['Type', 'نوع', 'type', 'نوع تراکنش']);
    const categoryVal = getField(row, ['Category', 'دسته‌بندی', 'دسته بندی', 'دسته', 'category']);
    const dateVal = getField(row, ['Date', 'تاریخ', 'transaction_date', 'date']);
    const accVal = getField(row, ['Bank Account', 'حساب بانکی', 'حساب', 'bank_account', 'bank_account_title', 'account']);
    const destAccVal = getField(row, ['Destination Account', 'حساب مقصد', 'destination_account', 'destination_account_title']);
    const contactVal = getField(row, ['Contact', 'مخاطب', 'طرف حساب', 'contact', 'contact_name']);
    const trackingVal = getField(row, ['Tracking Code', 'کد پیگیری', 'شماره پیگیری', 'tracking_code', 'ref']);
    const notesVal = getField(row, ['Notes', 'توضیحات', 'یادداشت', 'notes']);
    const statusVal = getField(row, ['Status', 'وضعیت', 'status']);

    const title = titleVal ? String(titleVal).trim() : '';
    const amount = parseAmount(amountVal);
    const type = parseTransactionType(typeVal);
    const transaction_date = parseExcelOrIsoDate(dateVal);

    return {
      type,
      amount,
      title,
      category: categoryVal ? String(categoryVal).trim() : 'متفرقه',
      bank_account: accVal ? String(accVal).trim() : '',
      destination_account: destAccVal ? String(destAccVal).trim() : '',
      contact: contactVal ? String(contactVal).trim() : '',
      transaction_date,
      tracking_code: trackingVal ? String(trackingVal).trim() : '',
      notes: notesVal ? String(notesVal).trim() : '',
      status: statusVal ? String(statusVal).trim() : 'completed',
      isValid: Boolean(title) && amount > 0
    };
  });
}
