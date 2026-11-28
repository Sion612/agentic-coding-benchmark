import type { AssetClass, Currency, Market, TransactionType } from '@shared/types';

export function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value == null ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(headers: string[], rows: Array<Array<string | number | null | undefined>>): string {
  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(escapeCsvCell).join(','));
  }
  return '\uFEFF' + lines.join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseCsvMatrix(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r') {
        if (clean[i + 1] === '\n') i++;
        row.push(cell.trim());
        if (row.some((c) => c !== '')) rows.push(row);
        row = [];
        cell = '';
      } else if (ch === '\n') {
        row.push(cell.trim());
        if (row.some((c) => c !== '')) rows.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }

  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

export interface ParsedCsvTxRow {
  rowIndex: number;
  date: string;
  type: TransactionType;
  symbol: string;
  name: string;
  assetClass: AssetClass;
  market: Market;
  shares: number;
  price: number;
  amount: number;
  fee: number;
  currency: Currency;
  note: string;
  valid: boolean;
  error?: string;
}

const VALID_TYPES = new Set<TransactionType>(['BUY', 'SELL', 'DIVIDEND', 'DEPOSIT', 'WITHDRAW']);
const VALID_CURRENCIES = new Set<Currency>(['CNY', 'USD', 'HKD']);

export function parseTransactionCsv(text: string): ParsedCsvTxRow[] {
  const matrix = parseCsvMatrix(text);
  if (matrix.length === 0) return [];

  const first = matrix[0].map((c) => c.toLowerCase());
  const hasHeader =
    first.includes('date') ||
    first.includes('日期') ||
    first.includes('type') ||
    first.includes('类型');

  const dataRows = hasHeader ? matrix.slice(1) : matrix;

  return dataRows.map((cols, idx) => {
    const date = cols[0] ?? '';
    const rawType = (cols[1] ?? '').toUpperCase() as TransactionType;
    const symbol = (cols[2] ?? '').toUpperCase();
    const name = cols[3] ?? symbol;
    const shares = Number(cols[4] ?? 0);
    const price = Number(cols[5] ?? 0);
    const rawAmount = Number(cols[6] ?? 0);
    const fee = Number(cols[7] ?? 0);
    const rawCurrency = (cols[8] ?? 'CNY').toUpperCase() as Currency;
    const note = cols[9] ?? '';

    const typeMap: Record<string, TransactionType> = {
      买入: 'BUY',
      卖出: 'SELL',
      分红: 'DIVIDEND',
      转入: 'DEPOSIT',
      转出: 'WITHDRAW',
    };
    const type = VALID_TYPES.has(rawType) ? rawType : typeMap[cols[1] ?? ''] ?? rawType;
    const currency = VALID_CURRENCIES.has(rawCurrency) ? rawCurrency : 'CNY';

    const amount = rawAmount > 0 ? rawAmount : shares * price;

    let error: string | undefined;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      error = '日期需为 YYYY-MM-DD 格式';
    } else if (!VALID_TYPES.has(type)) {
      error = '类型需为 BUY/SELL/DIVIDEND/DEPOSIT/WITHDRAW';
    } else if ((type === 'BUY' || type === 'SELL') && (!symbol || shares <= 0 || price <= 0)) {
      error = '买卖记录需填写代码、大于0的数量与单价';
    } else if (
      (type === 'DIVIDEND' || type === 'DEPOSIT' || type === 'WITHDRAW') &&
      amount <= 0
    ) {
      error = '金额必须大于 0';
    } else if (type === 'DIVIDEND' && !symbol) {
      error = '分红记录需填写对应资产代码';
    }

    const market: Market = symbol.endsWith('.HK')
      ? 'HK'
      : symbol.endsWith('.SH') || symbol.endsWith('.SZ')
      ? 'CN'
      : 'US';

    return {
      rowIndex: idx + 1,
      date,
      type,
      symbol,
      name,
      assetClass: 'EQUITY',
      market,
      shares: Number.isFinite(shares) ? shares : 0,
      price: Number.isFinite(price) ? price : 0,
      amount: Number.isFinite(amount) ? amount : 0,
      fee: Number.isFinite(fee) ? fee : 0,
      currency,
      note,
      valid: !error,
      error,
    };
  });
}

export const CSV_TEMPLATE = buildCsvContent(
  ['日期', '类型', '代码', '名称', '数量', '成交价', '金额', '手续费', '币种', '备注'],
  [
    ['2026-11-20', 'DEPOSIT', '', '', '', '', '50000', '0', 'CNY', '追加人民币入金'],
    ['2026-11-21', 'BUY', '510300.SH', '沪深300ETF', '5000', '4.15', '20750', '5', 'CNY', '定投增持'],
    ['2026-11-25', 'DIVIDEND', '600900.SH', '长江电力', '0', '0', '1200', '0', 'CNY', '分红到账'],
  ]
);
