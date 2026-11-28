import React, { useMemo, useState } from 'react';
import { Download, Upload, X } from 'lucide-react';
import {
  CSV_TEMPLATE,
  downloadTextFile,
  parseTransactionCsv,
} from '../lib/csv';
import { TX_TYPE_ZH, formatMoney } from '../lib/format';

interface ImportCsvModalProps {
  open: boolean;
  onClose: () => void;
  onImport: (rows: unknown[]) => Promise<{ importedCount: number; errors: Array<{ row: number; error: string }> }>;
}

export const ImportCsvModal: React.FC<ImportCsvModalProps> = ({
  open,
  onClose,
  onImport,
}) => {
  const [rawText, setRawText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [importing, setImporting] = useState(false);

  const parsed = useMemo(() => parseTransactionCsv(rawText), [rawText]);
  const validRows = useMemo(() => parsed.filter((r) => r.valid), [parsed]);

  if (!open) return null;

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setRawText(String(reader.result ?? ''));
      setStatusMsg('');
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleImport = async () => {
    if (validRows.length === 0) return;
    setImporting(true);
    setStatusMsg('');
    try {
      const res = await onImport(validRows);
      if (res.errors.length === 0) {
        onClose();
      } else {
        setStatusMsg(
          `成功导入 ${res.importedCount} 条，${res.errors.length} 条失败：${res.errors[0].error}`
        );
      }
    } catch (err) {
      setStatusMsg((err as Error).message);
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-label="批量导入交易 CSV"
        className="w-full max-w-[740px] rounded-xl border border-[var(--border)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
      >
        <div className="flex items-center justify-between border-b border-[var(--border)] px-6 py-4">
          <h2 className="section-heading">批量导入交易流水 (CSV)</h2>
          <button type="button" onClick={onClose} aria-label="关闭" className="btn-secondary !p-1.5">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4 overflow-y-auto">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="btn-secondary cursor-pointer">
              <Upload size={15} />
              <span>选择本地 CSV 文件</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFile}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => downloadTextFile('hengce-transactions-template.csv', CSV_TEMPLATE)}
              className="btn-secondary"
            >
              <Download size={15} />
              <span>下载标准 CSV 模板</span>
            </button>
          </div>

          <div>
            <label className="block text-[13px] text-[var(--text-muted)] mb-1">
              或直接粘贴 CSV 内容（列顺序：日期,类型,代码,名称,数量,成交价,金额,手续费,币种,备注）
            </label>
            <textarea
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="2026-11-20,BUY,510300.SH,沪深300ETF,2000,4.16,8320,5,CNY,定投加仓"
              className="field-input tnum"
            />
          </div>

          {parsed.length > 0 && (
            <div className="border border-[var(--border)] rounded-lg overflow-hidden">
              <div className="bg-[var(--bg-subtle)] px-3 py-2 text-[13px] font-medium text-[var(--text-secondary)]">
                预览解析结果：共 {parsed.length} 行，有效 {validRows.length} 行
              </div>
              <div className="max-h-[220px] overflow-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-[var(--bg-surface)]">
                      <th className="table-header-cell">日期</th>
                      <th className="table-header-cell">类型</th>
                      <th className="table-header-cell">标的</th>
                      <th className="table-header-cell text-right">金额</th>
                      <th className="table-header-cell">校验</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsed.map((r) => (
                      <tr key={r.rowIndex}>
                        <td className="table-cell tnum">{r.date}</td>
                        <td className="table-cell">{TX_TYPE_ZH[r.type] ?? r.type}</td>
                        <td className="table-cell tnum">{r.symbol || '账户现金'}</td>
                        <td className="table-cell text-right tnum">
                          {formatMoney(r.amount, r.currency)}
                        </td>
                        <td className="table-cell text-[13px]">
                          {r.valid ? (
                            <span className="text-[var(--accent)] font-medium">就绪</span>
                          ) : (
                            <span className="text-[var(--up)]">{r.error}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {statusMsg && (
            <div className="rounded-lg border border-[var(--up)] bg-[var(--up-soft)] px-3 py-2 text-[13px] text-[var(--up)]">
              {statusMsg}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary">
              关闭
            </button>
            <button
              type="button"
              disabled={importing || validRows.length === 0}
              onClick={handleImport}
              className="btn-primary"
            >
              {importing ? '导入中...' : `确认导入 (${validRows.length} 条)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
