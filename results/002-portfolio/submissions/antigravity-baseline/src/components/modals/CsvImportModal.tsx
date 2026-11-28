import React, { useMemo, useState } from 'react';
import { Download, Upload } from 'lucide-react';
import { parseTransactionCsvRows } from '../../../shared/finance/csv';
import { usePortfolio } from '../../context/PortfolioContext';
import { api } from '../../lib/api';
import { ModalShell } from '../ui/ModalShell';

const SAMPLE_CSV = `\uFEFFtrade_date,portfolio,symbol,asset_name,type,quantity,price,fee,currency,affects_cash,notes
2026-01-05,核心稳健账户,,,DEPOSIT,100000,1,0,CNY,1,年度新增储蓄入金
2026-01-06,核心稳健账户,510300.SS,沪深300ETF,BUY,5000,4.05,5,CNY,1,定投加仓沪深300
2026-02-15,全球科技成长,AAPL,苹果,DIVIDEND,1,48.5,4.85,USD,1,季度股息收入`;

export const CsvImportModal: React.FC = () => {
  const { csvImportOpen, setCsvImportOpen, portfolioId, refreshAll, toast } = usePortfolio();
  const [csvText, setCsvText] = useState('');
  const [importing, setImporting] = useState(false);

  const parsedRows = useMemo(() => {
    if (!csvText.trim()) return [];
    return parseTransactionCsvRows(csvText);
  }, [csvText]);

  const validRows = useMemo(() => parsedRows.filter((r) => !r.error), [parsedRows]);
  const errorCount = parsedRows.length - validRows.length;

  const handleDownloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'foliodesk-transactions-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result ?? ''));
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleImport = async () => {
    if (validRows.length === 0) {
      toast('没有可导入的有效数据行', 'error');
      return;
    }
    setImporting(true);
    try {
      const res = await api.importTransactions(
        validRows,
        portfolioId !== 'ALL' ? portfolioId : undefined
      );
      await refreshAll();
      toast(`成功导入 ${res.importedCount} 条交易流水`);
      setCsvText('');
      setCsvImportOpen(false);
    } catch (err) {
      toast(err instanceof Error ? err.message : '导入失败', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <ModalShell
      open={csvImportOpen}
      onClose={() => setCsvImportOpen(false)}
      title="批量导入 CSV 交易流水"
      subtitle="支持标准 UTF-8 CSV 格式，新标的代码将自动建档"
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <Upload className="h-3.5 w-3.5" />
            <span>选择本地 CSV 文件</span>
            <input type="file" accept=".csv,text/csv" onChange={handleFileChange} className="hidden" />
          </label>
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline dark:text-sky-400"
          >
            <Download className="h-3.5 w-3.5" />
            下载标准 CSV 模板
          </button>
        </div>

        <textarea
          rows={6}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder="可直接粘贴 CSV 内容（首行为表头 trade_date,portfolio,symbol,asset_name,type,quantity,price,fee,currency,affects_cash,notes）"
          className="mono w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-800 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
        />

        {parsedRows.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-700 dark:text-slate-200">
                解析预览：共 {parsedRows.length} 行，有效 {validRows.length} 行
              </span>
              {errorCount > 0 && (
                <span className="text-red-600 dark:text-red-400">
                  {errorCount} 行存在格式错误（导入时将跳过）
                </span>
              )}
            </div>

            <div className="max-h-48 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-slate-50 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                  <tr>
                    <th className="px-2.5 py-2">行</th>
                    <th className="px-2.5 py-2">日期</th>
                    <th className="px-2.5 py-2">代码</th>
                    <th className="px-2.5 py-2">类型</th>
                    <th className="px-2.5 py-2 text-right">数量</th>
                    <th className="px-2.5 py-2 text-right">价格</th>
                    <th className="px-2.5 py-2">校验状态</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {parsedRows.map((r) => (
                    <tr key={r.rowIndex}>
                      <td className="num px-2.5 py-1.5 text-slate-400">{r.rowIndex}</td>
                      <td className="num px-2.5 py-1.5">{r.trade_date}</td>
                      <td className="mono px-2.5 py-1.5">{r.symbol || '—'}</td>
                      <td className="px-2.5 py-1.5">{r.type}</td>
                      <td className="num px-2.5 py-1.5 text-right">{r.quantity}</td>
                      <td className="num px-2.5 py-1.5 text-right">{r.price}</td>
                      <td className="px-2.5 py-1.5">
                        {r.error ? (
                          <span className="text-red-600 dark:text-red-400">{r.error}</span>
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400">可导入</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setCsvImportOpen(false)}
            className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
          >
            取消
          </button>
          <button
            type="button"
            disabled={importing || validRows.length === 0}
            onClick={handleImport}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 dark:bg-sky-500 dark:text-slate-950"
          >
            {importing ? '导入中...' : `导入 ${validRows.length} 条记录`}
          </button>
        </div>
      </div>
    </ModalShell>
  );
};
