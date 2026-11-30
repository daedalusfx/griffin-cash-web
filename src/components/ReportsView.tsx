import React, { useState } from 'react';
import {
  MonthlyReportItem,
  YearlyReportItem,
  WeeklyReportItem,
  CategorySummary,
  Workspace,
  BankAccount,
  Transaction
} from '../types/finance.ts';
import { CashflowChart } from './Charts/CashflowChart.tsx';
import { YearlyChart } from './Charts/YearlyChart.tsx';
import { WeeklyChart } from './Charts/WeeklyChart.tsx';
import { CategoryDonutChart } from './Charts/CategoryDonutChart.tsx';
import {
  Calendar,
  PieChart,
  BarChart3,
  CalendarDays,
  Download,
  FileSpreadsheet
} from 'lucide-react';
import { formatCurrency } from '../utils/persianDate.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import {
  exportMonthlyReport,
  exportYearlyReport,
  exportWeeklyReport,
  exportCategoriesReport,
  exportFullFinancialWorkbook
} from '../utils/exportImport.ts';

interface ReportsViewProps {
  workspace: Workspace;
  workspaces: Workspace[];
  accounts: BankAccount[];
  transactions: Transaction[];
  monthlyReport: MonthlyReportItem[];
  yearlyReport: YearlyReportItem[];
  weeklyReport: WeeklyReportItem[];
  categoriesReport: {
    expenses: CategorySummary[];
    incomes: CategorySummary[];
    total_expense: number;
    total_income: number;
  };
  onExportSuccess: () => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  workspace,
  workspaces,
  accounts,
  transactions,
  monthlyReport,
  yearlyReport,
  weeklyReport,
  categoriesReport,
  onExportSuccess
}) => {
  const { lang, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<'monthly' | 'yearly' | 'weekly' | 'categories'>('monthly');
  const currencySymbol = workspace.currency_symbol || 'تومان';

  const totalIncome = monthlyReport.reduce((acc, m) => acc + m.income, 0);
  const totalExpense = monthlyReport.reduce((acc, m) => acc + m.expense, 0);
  const netSavings = totalIncome - totalExpense;
  const overallSavingsRate = totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

  const handleExportCurrentReport = (format: 'csv' | 'xlsx') => {
    if (activeTab === 'monthly') {
      exportMonthlyReport(monthlyReport, workspace.name, format, lang);
    } else if (activeTab === 'yearly') {
      exportYearlyReport(yearlyReport, workspace.name, format, lang);
    } else if (activeTab === 'weekly') {
      exportWeeklyReport(weeklyReport, workspace.name, format, lang);
    } else {
      exportCategoriesReport(categoriesReport, workspace.name, format, lang);
    }
    onExportSuccess();
  };

  const handleExportFullWorkbook = () => {
    exportFullFinancialWorkbook({
      workspace,
      workspaces,
      accounts,
      transactions,
      monthlyReport,
      yearlyReport,
      weeklyReport,
      categoriesReport,
      lang
    });
    onExportSuccess();
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <span>{t('reportsTitle')}</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {t('reportsSubtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto justify-between lg:justify-end">
          <div className="flex items-center gap-4 text-xs font-mono">
            <div>
              <span className="text-[10px] text-slate-400 block font-sans">{t('overallSavingsRate')}</span>
              <span className={`font-bold tabular-nums ${overallSavingsRate >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600'}`}>
                {overallSavingsRate}%
              </span>
            </div>
            <div className="h-6 w-px bg-slate-200 dark:border-slate-800" />
            <div>
              <span className="text-[10px] text-slate-400 block font-sans">{t('netPeriodBalance')}</span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                {formatCurrency(netSavings, currencySymbol, true, lang)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleExportCurrentReport('csv')}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-slate-500" />
              <span>{t('exportCsv')}</span>
            </button>

            <button
              type="button"
              onClick={() => handleExportCurrentReport('xlsx')}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-xl transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>{t('exportExcel')}</span>
            </button>

            <button
              type="button"
              onClick={handleExportFullWorkbook}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors shadow-xs whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{t('exportWorkbook')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Segmented Tab Navigation for Reports */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto">
        <button
          onClick={() => setActiveTab('monthly')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'monthly'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <Calendar className="w-4 h-4" />
          <span>{t('tabMonthly')}</span>
        </button>

        <button
          onClick={() => setActiveTab('yearly')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'yearly'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>{t('tabYearly')}</span>
        </button>

        <button
          onClick={() => setActiveTab('weekly')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'weekly'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <CalendarDays className="w-4 h-4" />
          <span>{t('tabWeekly')}</span>
        </button>

        <button
          onClick={() => setActiveTab('categories')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'categories'
              ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs font-bold'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
          }`}
        >
          <PieChart className="w-4 h-4" />
          <span>{t('tabCategories')}</span>
        </button>
      </div>

      {/* Tab 1: Monthly Cashflow Comparison */}
      {activeTab === 'monthly' && (
        <div className="space-y-6">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs">
            <div className="mb-4">
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('monthlyChartTitle')}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {t('monthlyChartSubtitle')}
              </p>
            </div>

            <CashflowChart data={monthlyReport} currencySymbol={currencySymbol} />
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800">
              <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {t('monthlyTableTitle')}
              </h4>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-800/50 text-[11px] text-slate-500 font-semibold">
                    <th className="py-3 px-4 text-start">{t('colMonth')}</th>
                    <th className="py-3 px-4 text-end">{t('colIncomeInflow')}</th>
                    <th className="py-3 px-4 text-end">{t('colExpenseOutflow')}</th>
                    <th className="py-3 px-4 text-end">{t('colNetCashflow')}</th>
                    <th className="py-3 px-4 text-end">{t('colCumulative')}</th>
                    <th className="py-3 px-4 text-center">{t('colTxCount')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-xs font-mono tabular-nums">
                  {monthlyReport.map(item => (
                    <tr key={item.key} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-200">
                        {item.key}
                      </td>
                      <td className="py-3 px-4 text-end text-emerald-600 dark:text-emerald-400 font-medium">
                        +{formatCurrency(item.income, currencySymbol, true, lang)}
                      </td>
                      <td className="py-3 px-4 text-end text-rose-600 dark:text-rose-400 font-medium">
                        -{formatCurrency(item.expense, currencySymbol, true, lang)}
                      </td>
                      <td className={`py-3 px-4 text-end font-bold ${
                        item.net >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-amber-600'
                      }`}>
                        {item.net >= 0 ? '+' : ''}{formatCurrency(item.net, currencySymbol, true, lang)}
                      </td>
                      <td className="py-3 px-4 text-end text-slate-700 dark:text-slate-300">
                        {formatCurrency(item.cumulative_balance, currencySymbol, true, lang)}
                      </td>
                      <td className="py-3 px-4 text-center text-slate-500">
                        {item.transaction_count}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Yearly Cashflow Comparison */}
      {activeTab === 'yearly' && (
        <div className="space-y-6">
          <YearlyChart data={yearlyReport} currencySymbol={currencySymbol} />
        </div>
      )}

      {/* Tab 3: Weekly Reports */}
      {activeTab === 'weekly' && (
        <div className="space-y-6">
          <WeeklyChart weeks={weeklyReport} currencySymbol={currencySymbol} />
        </div>
      )}

      {/* Tab 4: Categories Breakdown */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('expensesByCatTitle')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('expensesByCatSubtitle')}
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-rose-600 dark:text-rose-400">
                {formatCurrency(categoriesReport.total_expense, currencySymbol, true, lang)}
              </span>
            </div>

            <CategoryDonutChart
              categories={categoriesReport.expenses}
              totalAmount={categoriesReport.total_expense}
              currencySymbol={currencySymbol}
              type="expense"
            />
          </div>

          <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t('incomesByCatTitle')}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {t('incomesByCatSubtitle')}
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                {formatCurrency(categoriesReport.total_income, currencySymbol, true, lang)}
              </span>
            </div>

            <CategoryDonutChart
              categories={categoriesReport.incomes}
              totalAmount={categoriesReport.total_income}
              currencySymbol={currencySymbol}
              type="income"
            />
          </div>
        </div>
      )}
    </div>
  );
};
