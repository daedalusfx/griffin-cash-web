import React, { useState, useRef } from 'react';
import { X, Upload, FileSpreadsheet, Download, CheckCircle2, AlertCircle } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { parseImportFile, ParsedImportRow, downloadImportTemplate } from '../../utils/exportImport.ts';
import { formatCurrency, formatDateByLang } from '../../utils/persianDate.ts';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currencySymbol: string;
  onImport: (rows: ParsedImportRow[], options: { createMissingContacts: boolean }) => Promise<void>;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  onClose,
  currencySymbol,
  onImport
}) => {
  const { lang, t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [parsedRows, setParsedRows] = useState<ParsedImportRow[]>([]);
  const [createMissingContacts, setCreateMissingContacts] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(false);
  const [parsing, setParsing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  if (!isOpen) return null;

  const validRows = parsedRows.filter(r => r.isValid);
  const invalidCount = parsedRows.length - validRows.length;

  const handleFileSelected = async (file?: File) => {
    if (!file) return;
    setError('');
    setParsing(true);
    setFileName(file.name);
    try {
      const rows = await parseImportFile(file);
      setParsedRows(rows);
      if (rows.filter(r => r.isValid).length === 0) {
        setError(t('importErrorEmpty'));
      }
    } catch (err: any) {
      setError(err.message || t('importErrorEmpty'));
      setParsedRows([]);
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (validRows.length === 0) return;
    try {
      setLoading(true);
      setError('');
      await onImport(validRows, { createMissingContacts });
      setParsedRows([]);
      setFileName('');
      onClose();
    } catch (err: any) {
      setError(err.message || 'Import error');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setParsedRows([]);
    setFileName('');
    setError('');
    onClose();
  };

  const getTypeBadgeText = (type: string) => {
    if (type === 'income') return t('typeIncomeShort');
    if (type === 'expense') return t('typeExpenseShort');
    if (type === 'receivable') return t('typeReceivableShort');
    if (type === 'loan') return t('typeLoanShort');
    if (type === 'debt') return t('typeDebtShort');
    return t('typeTransferShort');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden my-6">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {t('importModalTitle')}
            </h3>
          </div>
          <button
            onClick={handleClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="p-3 text-xs text-rose-600 bg-rose-50 dark:bg-rose-950/40 rounded-lg flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Dropzone / File Picker */}
          <div
            onDragOver={e => e.preventDefault()}
            onDrop={e => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFileSelected(f);
            }}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-slate-200 dark:border-slate-700 hover:border-emerald-500 dark:hover:border-emerald-500 rounded-2xl p-6 text-center cursor-pointer transition-colors bg-slate-50/50 dark:bg-slate-800/30"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.xlsx,.xls"
              className="hidden"
              onChange={e => handleFileSelected(e.target.files?.[0])}
            />
            <Upload className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {fileName ? fileName : t('importDropHint')}
            </p>
            <p className="text-[11px] text-slate-400 mt-1">{t('importSupportedHint')}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={createMissingContacts}
                onChange={e => setCreateMissingContacts(e.target.checked)}
                className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              <span>{t('createMissingContactsLabel')}</span>
            </label>

            <button
              type="button"
              onClick={() => downloadImportTemplate(lang)}
              className="flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 hover:underline font-medium"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('downloadTemplate')}</span>
            </button>
          </div>

          {/* Preview Table */}
          {parsing && (
            <div className="py-8 text-center text-xs text-slate-400">...</div>
          )}

          {validRows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  {t('previewRowsTitle', { count: validRows.length })}
                </span>
                {invalidCount > 0 && (
                  <span className="text-[11px] text-amber-600">
                    {t('importInvalidNotice', { count: invalidCount })}
                  </span>
                )}
              </div>

              <div className="max-h-56 overflow-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                <table className="w-full text-xs border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-[11px] text-slate-500 sticky top-0">
                    <tr>
                      <th className="py-2 px-3 text-start">{t('colDate')}</th>
                      <th className="py-2 px-3 text-start">{t('colType')}</th>
                      <th className="py-2 px-3 text-start">{t('colTitle')}</th>
                      <th className="py-2 px-3 text-start">{t('colCategory')}</th>
                      <th className="py-2 px-3 text-end">{t('colAmount')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {validRows.slice(0, 50).map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                          {formatDateByLang(row.transaction_date, lang)}
                        </td>
                        <td className="py-2 px-3 whitespace-nowrap font-medium">
                          {getTypeBadgeText(row.type)}
                        </td>
                        <td className="py-2 px-3 text-slate-900 dark:text-slate-100 font-medium">
                          {row.title}
                        </td>
                        <td className="py-2 px-3 text-slate-500">{row.category}</td>
                        <td className="py-2 px-3 text-end font-mono tabular-nums font-semibold">
                          {formatCurrency(row.amount, currencySymbol, false, lang)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            disabled={loading || validRows.length === 0}
            onClick={handleConfirmImport}
            className="px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-xl transition-colors shadow-xs"
          >
            {loading ? t('importingProgress') : t('importActionBtn', { count: validRows.length })}
          </button>
        </div>
      </div>
    </div>
  );
};
