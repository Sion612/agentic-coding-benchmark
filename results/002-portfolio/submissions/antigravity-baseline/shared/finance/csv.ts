import type { Asset, Currency, HoldingPosition, Portfolio, Transaction, TransactionType } from '../types.js';

function escapeCsvCell(val: string | number | null | undefined): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function parseCsv(text: string): string[][] {
  const cleaned = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inQuotes) {
      if (ch === '"') {
        if (cleaned[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (cleaned[i + 1] === '\n') i += 1;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

export function transactionsToCsv(
  transactions: Transaction[],
  assets: Asset[],
  portfolios: Portfolio[]
): string {
  const assetMap = new Map(assets.map((a) => [a.id, a]));
  const portfolioMap = new Map(portfolios.map((p) => [p.id, p]));

  const header = [
    'trade_date',
    'portfolio',
    'symbol',
    'asset_name',
    'type',
    'quantity',
    'price',
    'fee',
    'currency',
    'affects_cash',
    'notes',
  ];

  const lines = [header.join(',')];
  for (const tx of transactions) {
    const asset = tx.asset_id ? assetMap.get(tx.asset_id) : undefined;
    const portfolio = portfolioMap.get(tx.portfolio_id);
    lines.push(
      [
        tx.trade_date,
        portfolio?.name ?? tx.portfolio_id,
        asset?.symbol ?? '',
        asset?.name ?? '',
        tx.type,
        tx.quantity,
        tx.price,
        tx.fee,
        tx.currency,
        tx.affects_cash,
        tx.notes,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return '\uFEFF' + lines.join('\r\n');
}

export function holdingsToCsv(holdings: HoldingPosition[], baseCurrency: Currency): string {
  const header = [
    '代码',
    '名称',
    '资产类别',
    '市场',
    '币种',
    '持有数量',
    '持仓均价(原币)',
    '最新价(原币)',
    '持仓市值(原币)',
    `持仓市值(${baseCurrency})`,
    `浮动盈亏(${baseCurrency})`,
    '浮盈率(%)',
    '权重(%)',
    '投资逻辑备注',
  ];

  const lines = [header.join(',')];
  for (const h of holdings) {
    lines.push(
      [
        h.asset.symbol,
        h.asset.name,
        h.asset.asset_class,
        h.asset.market,
        h.asset.currency,
        h.shares.toFixed(4),
        h.avgCostNative.toFixed(4),
        h.asset.current_price.toFixed(4),
        h.marketValueNative.toFixed(2),
        h.marketValueBase.toFixed(2),
        h.unrealizedPnlBase.toFixed(2),
        h.unrealizedPnlPct.toFixed(2),
        h.weightPct.toFixed(2),
        h.asset.notes,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return '\uFEFF' + lines.join('\r\n');
}

export interface ParsedTransactionCsvRow {
  rowIndex: number;
  trade_date: string;
  portfolio: string;
  symbol: string;
  asset_name: string;
  type: TransactionType;
  quantity: number;
  price: number;
  fee: number;
  currency: Currency;
  affects_cash: number;
  notes: string;
  error?: string;
}

const VALID_TYPES = new Set<TransactionType>([
  'BUY',
  'SELL',
  'DIVIDEND',
  'DEPOSIT',
  'WITHDRAW',
  'FEE',
  'SPLIT',
]);
const VALID_CCYS = new Set<Currency>(['CNY', 'USD', 'HKD', 'EUR', 'JPY']);

export function parseTransactionCsvRows(text: string): ParsedTransactionCsvRow[] {
  const grid = parseCsv(text);
  if (grid.length < 2) return [];

  const header = grid[0].map((h) => h.trim().toLowerCase());
  const col = (name: string, fallbackIdx: number): number => {
    const idx = header.indexOf(name);
    return idx >= 0 ? idx : fallbackIdx;
  };

  const results: ParsedTransactionCsvRow[] = [];

  for (let i = 1; i < grid.length; i++) {
    const r = grid[i];
    const get = (idx: number) => (r[idx] ?? '').trim();

    const trade_date = get(col('trade_date', 0));
    const portfolio = get(col('portfolio', 1));
    const symbol = get(col('symbol', 2)).toUpperCase();
    const asset_name = get(col('asset_name', 3));
    const type = get(col('type', 4)).toUpperCase() as TransactionType;
    const quantity = Number(get(col('quantity', 5)));
    const price = Number(get(col('price', 6)) || '0');
    const fee = Number(get(col('fee', 7)) || '0');
    const currency = (get(col('currency', 8)) || 'CNY').toUpperCase() as Currency;
    const affectsRaw = get(col('affects_cash', 9));
    const affects_cash = affectsRaw === '0' || affectsRaw.toLowerCase() === 'false' ? 0 : 1;
    const notes = get(col('notes', 10));

    const errors: string[] = [];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trade_date)) errors.push('日期格式须为 YYYY-MM-DD');
    if (!VALID_TYPES.has(type)) errors.push('交易类型无效');
    if (!Number.isFinite(quantity) || quantity <= 0) errors.push('数量须大于 0');
    if (!Number.isFinite(price) || price < 0) errors.push('价格无效');
    if (!Number.isFinite(fee) || fee < 0) errors.push('手续费无效');
    if (!VALID_CCYS.has(currency)) errors.push('币种无效');
    if ((type === 'BUY' || type === 'SELL' || type === 'SPLIT') && !symbol) {
      errors.push('买卖或拆股记录必须填写标的代码');
    }

    results.push({
      rowIndex: i + 1,
      trade_date,
      portfolio,
      symbol,
      asset_name,
      type,
      quantity,
      price,
      fee,
      currency,
      affects_cash,
      notes,
      error: errors.length > 0 ? errors.join('；') : undefined,
    });
  }

  return results;
}
