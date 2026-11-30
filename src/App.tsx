/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { api } from './services/api.ts';
import {
  Workspace,
  BankAccount,
  Contact,
  Transaction,
  WorkspaceSummary,
  MonthlyReportItem,
  YearlyReportItem,
  WeeklyReportItem,
  CategorySummary,
  TransactionType
} from './types/finance.ts';

import { LanguageProvider, useLanguage } from './i18n/LanguageContext.tsx';
import { ParsedImportRow } from './utils/exportImport.ts';

import { Navbar } from './components/Navbar.tsx';
import { DashboardView } from './components/DashboardView.tsx';
import { TransactionsView } from './components/TransactionsView.tsx';
import { ReceivablesView } from './components/ReceivablesView.tsx';
import { AccountsView } from './components/AccountsView.tsx';
import { ContactsView } from './components/ContactsView.tsx';
import { ReportsView } from './components/ReportsView.tsx';

import { WorkspaceModal } from './components/Modals/WorkspaceModal.tsx';
import { TransactionModal } from './components/Modals/TransactionModal.tsx';
import { AccountModal } from './components/Modals/AccountModal.tsx';
import { ContactModal } from './components/Modals/ContactModal.tsx';
import { ContactStatementModal } from './components/Modals/ContactStatementModal.tsx';
import { ImportModal } from './components/Modals/ImportModal.tsx';
import { SettleReceivableModal } from './components/Modals/SettleReceivableModal.tsx';
import { Loader2 } from 'lucide-react';

function AppShell() {
  const { t } = useLanguage();

  // Theme state
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('radin_theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('radin_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('radin_theme', 'light');
    }
  }, [isDark]);

  const toggleDark = () => setIsDark(prev => !prev);

  // Active navigation tab
  const [currentTab, setCurrentTab] = useState<string>('dashboard');

  // Workspaces
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null);

  // Data for active workspace
  const [accounts, setAccounts] = useState<BankAccount[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [summary, setSummary] = useState<WorkspaceSummary | null>(null);
  const [monthlyReport, setMonthlyReport] = useState<MonthlyReportItem[]>([]);
  const [yearlyReport, setYearlyReport] = useState<YearlyReportItem[]>([]);
  const [weeklyReport, setWeeklyReport] = useState<WeeklyReportItem[]>([]);
  const [categoriesReport, setCategoriesReport] = useState<{
    expenses: CategorySummary[];
    incomes: CategorySummary[];
    total_expense: number;
    total_income: number;
  }>({ expenses: [], incomes: [], total_expense: 0, total_income: 0 });

  const [loading, setLoading] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ text, type });
    setTimeout(() => setFeedback(null), 3500);
  };

  // Modals
  const [isWorkspaceModalOpen, setIsWorkspaceModalOpen] = useState(false);
  const [editingWorkspace, setEditingWorkspace] = useState<Workspace | null>(null);

  const [isTransactionModalOpen, setIsTransactionModalOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [defaultTxType, setDefaultTxType] = useState<TransactionType>('expense');
  const [defaultTxContactId, setDefaultTxContactId] = useState<string>('');

  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<BankAccount | null>(null);

  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);

  const [statementContact, setStatementContact] = useState<Contact | null>(null);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [settlingReceivable, setSettlingReceivable] = useState<Transaction | null>(null);

  // Initial Load: Workspaces
  const loadWorkspaces = useCallback(async () => {
    try {
      setLoading(true);
      const wsList = await api.getWorkspaces();
      setWorkspaces(wsList);
      if (wsList.length > 0) {
        setCurrentWorkspace(prev => {
          if (prev && wsList.some(w => w.id === prev.id)) {
            return wsList.find(w => w.id === prev.id) || wsList[0];
          }
          return wsList[0];
        });
      }
    } catch (err: any) {
      showFeedback(err.message || 'Error', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspaces();
  }, [loadWorkspaces]);

  // Load details for current workspace
  const loadWorkspaceData = useCallback(async (wsId: string) => {
    try {
      const [accs, conts, txs, sum, monthly, yearly, weekly, cats] = await Promise.all([
        api.getBankAccounts(wsId),
        api.getContacts(wsId),
        api.getTransactions(wsId),
        api.getSummary(wsId),
        api.getMonthlyReport(wsId),
        api.getYearlyReport(wsId),
        api.getWeeklyReport(wsId),
        api.getCategoriesReport(wsId)
      ]);

      setAccounts(accs);
      setContacts(conts);
      setTransactions(txs);
      setSummary(sum);
      setMonthlyReport(monthly);
      setYearlyReport(yearly);
      setWeeklyReport(weekly);
      setCategoriesReport(cats);
    } catch (err: any) {
      console.error(err);
      showFeedback(err.message || 'Sync error', 'error');
    }
  }, []);

  useEffect(() => {
    if (currentWorkspace?.id) {
      loadWorkspaceData(currentWorkspace.id);
    }
  }, [currentWorkspace?.id, loadWorkspaceData]);

  // Handlers for Workspaces
  const handleSaveWorkspace = async (data: Partial<Workspace>) => {
    if (editingWorkspace) {
      const updated = await api.updateWorkspace(editingWorkspace.id, data);
      showFeedback(t('msgWsUpdated'));
      await loadWorkspaces();
      setCurrentWorkspace(updated);
    } else {
      const created = await api.createWorkspace(data);
      showFeedback(t('msgWsCreated'));
      await loadWorkspaces();
      setCurrentWorkspace(created);
    }
  };

  const handleResetDemoData = async () => {
    if (window.confirm(t('confirmResetDemo'))) {
      try {
        setLoading(true);
        await api.resetDemoData();
        showFeedback(t('msgDemoReset'));
        await loadWorkspaces();
      } catch (err: any) {
        showFeedback(err.message, 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  // Handlers for Transactions
  const handleSaveTransaction = async (data: Partial<Transaction>) => {
    if (!currentWorkspace) return;
    if (editingTransaction) {
      await api.updateTransaction(editingTransaction.id, data);
      showFeedback(t('msgTxUpdated'));
    } else {
      await api.createTransaction(currentWorkspace.id, data);
      showFeedback(t('msgTxCreated'));
    }
    await loadWorkspaceData(currentWorkspace.id);
    await loadWorkspaces();
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!currentWorkspace) return;
    await api.deleteTransaction(id);
    showFeedback(t('msgTxDeleted'));
    await loadWorkspaceData(currentWorkspace.id);
    await loadWorkspaces();
  };

  const handleImportTransactions = async (
    rows: ParsedImportRow[],
    options: { createMissingContacts: boolean }
  ) => {
    if (!currentWorkspace) return;
    const res = await api.importTransactions(currentWorkspace.id, rows, options);
    showFeedback(t('importSuccessMsg', { count: res.imported_count }));
    await loadWorkspaceData(currentWorkspace.id);
    await loadWorkspaces();
  };

  const handleConfirmReceivableDeposit = async (
    txId: string,
    payload: { status: 'completed'; bank_account_id?: string; transaction_date?: string; tracking_code?: string }
  ) => {
    if (!currentWorkspace) return;
    await api.updateTransaction(txId, payload);
    showFeedback(t('msgReceivableSettled'));
    await loadWorkspaceData(currentWorkspace.id);
    await loadWorkspaces();
  };

  const handleMarkReceivableUnpaid = async (tx: Transaction) => {
    if (!currentWorkspace) return;
    await api.updateTransaction(tx.id, { status: 'pending' });
    showFeedback(t('msgReceivableReverted'));
    await loadWorkspaceData(currentWorkspace.id);
    await loadWorkspaces();
  };

  // Handlers for Bank Accounts
  const handleSaveAccount = async (data: Partial<BankAccount>) => {
    if (!currentWorkspace) return;
    if (editingAccount) {
      await api.updateBankAccount(editingAccount.id, data);
      showFeedback(t('msgAccUpdated'));
    } else {
      await api.createBankAccount(currentWorkspace.id, data);
      showFeedback(t('msgAccCreated'));
    }
    await loadWorkspaceData(currentWorkspace.id);
    await loadWorkspaces();
  };

  const handleDeleteAccount = async (id: string) => {
    if (!currentWorkspace) return;
    await api.deleteBankAccount(id);
    showFeedback(t('msgAccDeleted'));
    await loadWorkspaceData(currentWorkspace.id);
    await loadWorkspaces();
  };

  // Handlers for Contacts
  const handleSaveContact = async (data: Partial<Contact>) => {
    if (!currentWorkspace) return;
    if (editingContact) {
      await api.updateContact(editingContact.id, data);
      showFeedback(t('msgContactUpdated'));
    } else {
      await api.createContact(currentWorkspace.id, data);
      showFeedback(t('msgContactCreated'));
    }
    await loadWorkspaceData(currentWorkspace.id);
  };

  const handleDeleteContact = async (id: string) => {
    if (!currentWorkspace) return;
    await api.deleteContact(id);
    showFeedback(t('msgContactDeleted'));
    await loadWorkspaceData(currentWorkspace.id);
  };

  const openNewTx = (type: TransactionType = 'expense', contactId: string = '') => {
    setEditingTransaction(null);
    setDefaultTxType(type);
    setDefaultTxContactId(contactId);
    setIsTransactionModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 antialiased selection:bg-emerald-500 selection:text-white">
      {/* Feedback Toast */}
      {feedback && (
        <div className="fixed bottom-5 start-5 z-50">
          <div className={`px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
              : 'bg-rose-600 text-white'
          }`}>
            <span>{feedback.text}</span>
          </div>
        </div>
      )}

      {/* Navigation Top Bar */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        workspaces={workspaces}
        currentWorkspace={currentWorkspace}
        onSelectWorkspace={ws => setCurrentWorkspace(ws)}
        onOpenNewWorkspaceModal={() => {
          setEditingWorkspace(null);
          setIsWorkspaceModalOpen(true);
        }}
        onOpenNewTransactionModal={() => openNewTx('expense')}
        onResetDemoData={handleResetDemoData}
        pendingReceivablesCount={summary?.pending_receivables_count || 0}
        isDark={isDark}
        toggleDark={toggleDark}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        {loading ? (
          <div className="h-96 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
            <span className="text-xs">{t('loadingDb')}</span>
          </div>
        ) : !currentWorkspace ? (
          <div className="text-center py-20">
            <p className="text-sm text-slate-500">{t('noActiveWorkspace')}</p>
            <button
              onClick={() => {
                setEditingWorkspace(null);
                setIsWorkspaceModalOpen(true);
              }}
              className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 rounded-xl"
            >
              {t('createFirstWorkspace')}
            </button>
          </div>
        ) : (
          <>
            {currentTab === 'dashboard' && (
              <DashboardView
                workspace={currentWorkspace}
                workspaces={workspaces}
                summary={summary}
                accounts={accounts}
                contacts={contacts}
                transactions={transactions}
                monthlyReport={monthlyReport}
                onSelectWorkspace={ws => setCurrentWorkspace(ws)}
                onOpenNewTransaction={() => openNewTx('expense')}
                onOpenNewAccount={() => {
                  setEditingAccount(null);
                  setIsAccountModalOpen(true);
                }}
                onOpenNewContact={() => {
                  setEditingContact(null);
                  setIsContactModalOpen(true);
                }}
                onSelectTab={setCurrentTab}
                onSelectContactForStatement={c => setStatementContact(c)}
                onEditTransaction={tx => {
                  setEditingTransaction(tx);
                  setIsTransactionModalOpen(true);
                }}
              />
            )}

            {currentTab === 'transactions' && (
              <TransactionsView
                workspace={currentWorkspace}
                transactions={transactions}
                accounts={accounts}
                contacts={contacts}
                currencySymbol={currentWorkspace.currency_symbol}
                onOpenNewTransaction={() => openNewTx('expense')}
                onEditTransaction={tx => {
                  setEditingTransaction(tx);
                  setIsTransactionModalOpen(true);
                }}
                onDeleteTransaction={handleDeleteTransaction}
                onMarkAsDeposited={tx => setSettlingReceivable(tx)}
                onMarkAsUnpaid={handleMarkReceivableUnpaid}
                onOpenImportModal={() => setIsImportModalOpen(true)}
                onExportSuccess={() => showFeedback(t('exportSuccessMsg'))}
              />
            )}

            {currentTab === 'receivables' && (
              <ReceivablesView
                workspace={currentWorkspace}
                transactions={transactions}
                accounts={accounts}
                contacts={contacts}
                currencySymbol={currentWorkspace.currency_symbol}
                onOpenNewReceivable={() => openNewTx('receivable')}
                onEditTransaction={tx => {
                  setEditingTransaction(tx);
                  setIsTransactionModalOpen(true);
                }}
                onDeleteTransaction={handleDeleteTransaction}
                onMarkAsDeposited={tx => setSettlingReceivable(tx)}
                onMarkAsUnpaid={handleMarkReceivableUnpaid}
              />
            )}

            {currentTab === 'accounts' && (
              <AccountsView
                accounts={accounts}
                workspace={currentWorkspace}
                currencySymbol={currentWorkspace.currency_symbol}
                onOpenNewAccount={() => {
                  setEditingAccount(null);
                  setIsAccountModalOpen(true);
                }}
                onEditAccount={acc => {
                  setEditingAccount(acc);
                  setIsAccountModalOpen(true);
                }}
                onDeleteAccount={handleDeleteAccount}
                onOpenTransfer={() => openNewTx('transfer')}
              />
            )}

            {currentTab === 'contacts' && (
              <ContactsView
                contacts={contacts}
                workspace={currentWorkspace}
                currencySymbol={currentWorkspace.currency_symbol}
                onOpenNewContact={() => {
                  setEditingContact(null);
                  setIsContactModalOpen(true);
                }}
                onEditContact={c => {
                  setEditingContact(c);
                  setIsContactModalOpen(true);
                }}
                onDeleteContact={handleDeleteContact}
                onViewStatement={c => setStatementContact(c)}
                onNewTransactionWithContact={c => openNewTx('expense', c.id)}
              />
            )}

            {currentTab === 'reports' && (
              <ReportsView
                workspace={currentWorkspace}
                workspaces={workspaces}
                accounts={accounts}
                transactions={transactions}
                monthlyReport={monthlyReport}
                yearlyReport={yearlyReport}
                weeklyReport={weeklyReport}
                categoriesReport={categoriesReport}
                onExportSuccess={() => showFeedback(t('exportSuccessMsg'))}
              />
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/70 dark:border-slate-800/80 py-4 px-6 text-center text-xs text-slate-400">
        {t('footerText')}
      </footer>

      {/* Modals */}
      <WorkspaceModal
        isOpen={isWorkspaceModalOpen}
        onClose={() => setIsWorkspaceModalOpen(false)}
        onSave={handleSaveWorkspace}
        initialData={editingWorkspace}
      />

      <TransactionModal
        isOpen={isTransactionModalOpen}
        onClose={() => setIsTransactionModalOpen(false)}
        onSave={handleSaveTransaction}
        initialData={editingTransaction}
        accounts={accounts}
        contacts={contacts}
        currencySymbol={currentWorkspace?.currency_symbol || 'تومان'}
        defaultType={defaultTxType}
        defaultContactId={defaultTxContactId}
      />

      <AccountModal
        isOpen={isAccountModalOpen}
        onClose={() => setIsAccountModalOpen(false)}
        onSave={handleSaveAccount}
        initialData={editingAccount}
        currencySymbol={currentWorkspace?.currency_symbol || 'تومان'}
      />

      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        onSave={handleSaveContact}
        initialData={editingContact}
      />

      <ContactStatementModal
        isOpen={Boolean(statementContact)}
        onClose={() => setStatementContact(null)}
        contact={statementContact}
        workspaceId={currentWorkspace?.id || ''}
        currencySymbol={currentWorkspace?.currency_symbol || 'تومان'}
        onNewTransactionWithContact={c => openNewTx('expense', c.id)}
      />

      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        currencySymbol={currentWorkspace?.currency_symbol || 'تومان'}
        onImport={handleImportTransactions}
      />

      <SettleReceivableModal
        isOpen={Boolean(settlingReceivable)}
        onClose={() => setSettlingReceivable(null)}
        transaction={settlingReceivable}
        accounts={accounts}
        currencySymbol={currentWorkspace?.currency_symbol || 'تومان'}
        onConfirm={handleConfirmReceivableDeposit}
      />
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppShell />
    </LanguageProvider>
  );
}
