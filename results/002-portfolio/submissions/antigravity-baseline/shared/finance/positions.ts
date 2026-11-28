import type {
  Asset,
  CashBalance,
  CostBasisMethod,
  Currency,
  HoldingPosition,
  TaxLot,
  Transaction,
  TransactionType,
} from '../types.js';
import { convertCurrency, getFxRate } from './fx.js';

const TYPE_PRIORITY: Record<TransactionType, number> = {
  DEPOSIT: 0,
  SPLIT: 1,
  BUY: 2,
  DIVIDEND: 3,
  SELL: 4,
  FEE: 5,
  WITHDRAW: 6,
};

const EPSILON = 1e-8;

export function sortTransactionsChronologically(transactions: Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    const dateCmp = a.trade_date.localeCompare(b.trade_date);
    if (dateCmp !== 0) return dateCmp;
    const prioCmp = (TYPE_PRIORITY[a.type] ?? 9) - (TYPE_PRIORITY[b.type] ?? 9);
    if (prioCmp !== 0) return prioCmp;
    return a.created_at.localeCompare(b.created_at);
  });
}

export interface ClosedTradeStats {
  count: number;
  wins: number;
  grossProfitBase: number;
  grossLossBase: number;
  winRatePct: number | null;
  profitFactor: number | null;
}

export interface PositionsComputationResult {
  holdings: HoldingPosition[];
  cashBalances: CashBalance[];
  totalHoldingsValueBase: number;
  totalCashBase: number;
  totalNetWorthBase: number;
  totalCostBasisBase: number;
  totalUnrealizedPnlBase: number;
  totalRealizedPnlBase: number;
  totalDividendsBase: number;
  totalFeesBase: number;
  dayChangeBase: number;
  dayChangePct: number;
  netInvestedBase: number;
  closedTradeStats: ClosedTradeStats;
}

interface AssetLedgerState {
  asset: Asset;
  shares: number;
  wacCostNative: number;
  lots: TaxLot[];
  realizedPnlNative: number;
  dividendsNative: number;
  feesNative: number;
}

export function computePositions(params: {
  transactions: Transaction[];
  assets: Asset[];
  fxMap: Record<Currency, number>;
  baseCurrency: Currency;
  costBasisMethod: CostBasisMethod;
  portfolioId?: string;
}): PositionsComputationResult {
  const { transactions, assets, fxMap, baseCurrency, costBasisMethod, portfolioId } = params;

  const assetMap = new Map<string, Asset>(assets.map((a) => [a.id, a]));
  const filteredTx =
    portfolioId && portfolioId !== 'ALL'
      ? transactions.filter((t) => t.portfolio_id === portfolioId)
      : transactions;

  const sortedTx = sortTransactionsChronologically(filteredTx);

  const ledgers = new Map<string, AssetLedgerState>();
  const cashNativeMap = new Map<Currency, number>();

  let netInvestedBase = 0;
  let totalFeesBase = 0;
  let unattributedDividendsBase = 0;

  let closedCount = 0;
  let closedWins = 0;
  let grossProfitBase = 0;
  let grossLossBase = 0;

  const addCash = (currency: Currency, delta: number) => {
    cashNativeMap.set(currency, (cashNativeMap.get(currency) ?? 0) + delta);
  };

  const getOrCreateLedger = (assetId: string): AssetLedgerState | null => {
    const existing = ledgers.get(assetId);
    if (existing) return existing;
    const asset = assetMap.get(assetId);
    if (!asset) return null;
    const state: AssetLedgerState = {
      asset,
      shares: 0,
      wacCostNative: 0,
      lots: [],
      realizedPnlNative: 0,
      dividendsNative: 0,
      feesNative: 0,
    };
    ledgers.set(assetId, state);
    return state;
  };

  for (const tx of sortedTx) {
    const fee = Math.max(0, tx.fee || 0);
    const qty = Math.max(0, tx.quantity || 0);
    const price = Math.max(0, tx.price || 0);

    if (fee > 0) {
      totalFeesBase += convertCurrency(fee, tx.currency, baseCurrency, fxMap);
    }

    switch (tx.type) {
      case 'DEPOSIT': {
        const amount = qty * (price > 0 ? price : 1) - fee;
        addCash(tx.currency, amount);
        netInvestedBase += convertCurrency(qty * (price > 0 ? price : 1), tx.currency, baseCurrency, fxMap);
        break;
      }

      case 'WITHDRAW': {
        const gross = qty * (price > 0 ? price : 1);
        addCash(tx.currency, -(gross + fee));
        netInvestedBase -= convertCurrency(gross, tx.currency, baseCurrency, fxMap);
        break;
      }

      case 'FEE': {
        const feeAmount = fee > 0 ? fee : qty * (price > 0 ? price : 1);
        if (fee === 0 && feeAmount > 0) {
          totalFeesBase += convertCurrency(feeAmount, tx.currency, baseCurrency, fxMap);
        }
        if (tx.affects_cash === 1) {
          addCash(tx.currency, -feeAmount);
        }
        if (tx.asset_id) {
          const ledger = getOrCreateLedger(tx.asset_id);
          if (ledger) ledger.feesNative += feeAmount;
        }
        break;
      }

      case 'DIVIDEND': {
        const grossDiv = qty * (price > 0 ? price : 1);
        const netDiv = grossDiv - fee;
        if (tx.affects_cash === 1) {
          addCash(tx.currency, netDiv);
        }
        if (tx.asset_id) {
          const ledger = getOrCreateLedger(tx.asset_id);
          if (ledger) {
            const divInAssetCcy = convertCurrency(netDiv, tx.currency, ledger.asset.currency, fxMap);
            ledger.dividendsNative += divInAssetCcy;
            ledger.feesNative += convertCurrency(fee, tx.currency, ledger.asset.currency, fxMap);
          } else {
            unattributedDividendsBase += convertCurrency(netDiv, tx.currency, baseCurrency, fxMap);
          }
        } else {
          unattributedDividendsBase += convertCurrency(netDiv, tx.currency, baseCurrency, fxMap);
        }
        break;
      }

      case 'BUY': {
        if (!tx.asset_id || qty <= EPSILON) break;
        const ledger = getOrCreateLedger(tx.asset_id);
        if (!ledger) break;

        const grossTx = qty * price;
        const totalCostTx = grossTx + fee;
        const costInAssetCcy = convertCurrency(totalCostTx, tx.currency, ledger.asset.currency, fxMap);

        ledger.shares += qty;
        ledger.wacCostNative += costInAssetCcy;
        ledger.feesNative += convertCurrency(fee, tx.currency, ledger.asset.currency, fxMap);
        ledger.lots.push({
          id: tx.id,
          date: tx.trade_date,
          originalQuantity: qty,
          remainingQuantity: qty,
          unitCostNative: costInAssetCcy / qty,
          costNative: costInAssetCcy,
        });

        if (tx.affects_cash === 1) {
          addCash(tx.currency, -totalCostTx);
        } else {
          netInvestedBase += convertCurrency(totalCostTx, tx.currency, baseCurrency, fxMap);
        }
        break;
      }

      case 'SELL': {
        if (!tx.asset_id || qty <= EPSILON) break;
        const ledger = getOrCreateLedger(tx.asset_id);
        if (!ledger) break;

        const sellQty = Math.min(qty, ledger.shares);
        const proceedsTx = qty * price - fee;
        const proceedsAssetCcy = convertCurrency(proceedsTx, tx.currency, ledger.asset.currency, fxMap);
        ledger.feesNative += convertCurrency(fee, tx.currency, ledger.asset.currency, fxMap);

        let costRemovedNative = 0;

        if (sellQty > EPSILON && ledger.shares > EPSILON) {
          if (costBasisMethod === 'WAC') {
            const avgUnitCost = ledger.wacCostNative / ledger.shares;
            costRemovedNative = avgUnitCost * sellQty;
          } else {
            // FIFO lot consumption
            let remainingToSell = sellQty;
            for (const lot of ledger.lots) {
              if (remainingToSell <= EPSILON) break;
              if (lot.remainingQuantity <= EPSILON) continue;
              const take = Math.min(lot.remainingQuantity, remainingToSell);
              costRemovedNative += take * lot.unitCostNative;
              lot.remainingQuantity -= take;
              lot.costNative = lot.remainingQuantity * lot.unitCostNative;
              remainingToSell -= take;
            }
            ledger.lots = ledger.lots.filter((l) => l.remainingQuantity > EPSILON);
          }

          // Keep WAC & FIFO structures synced when shares are reduced
          if (costBasisMethod === 'WAC') {
            // Proportionally consume lots as well so openLots remain meaningful
            let remainingToSell = sellQty;
            for (const lot of ledger.lots) {
              if (remainingToSell <= EPSILON) break;
              if (lot.remainingQuantity <= EPSILON) continue;
              const take = Math.min(lot.remainingQuantity, remainingToSell);
              lot.remainingQuantity -= take;
              lot.costNative = lot.remainingQuantity * lot.unitCostNative;
              remainingToSell -= take;
            }
            ledger.lots = ledger.lots.filter((l) => l.remainingQuantity > EPSILON);
          }

          ledger.shares = Math.max(0, ledger.shares - sellQty);
          ledger.wacCostNative =
            ledger.shares <= EPSILON ? 0 : Math.max(0, ledger.wacCostNative - costRemovedNative);
        }

        const realizedNative = proceedsAssetCcy - costRemovedNative;
        ledger.realizedPnlNative += realizedNative;

        const realizedBase = convertCurrency(realizedNative, ledger.asset.currency, baseCurrency, fxMap);
        closedCount += 1;
        if (realizedBase > 0) {
          closedWins += 1;
          grossProfitBase += realizedBase;
        } else if (realizedBase < 0) {
          grossLossBase += Math.abs(realizedBase);
        }

        if (tx.affects_cash === 1) {
          addCash(tx.currency, proceedsTx);
        } else {
          netInvestedBase -= convertCurrency(proceedsTx, tx.currency, baseCurrency, fxMap);
        }
        break;
      }

      case 'SPLIT': {
        if (!tx.asset_id || qty <= EPSILON) break;
        const ledger = getOrCreateLedger(tx.asset_id);
        if (!ledger || ledger.shares <= EPSILON) break;

        const ratio = qty; // e.g., 2 means 2-for-1 split, 10 means 10-for-1
        ledger.shares *= ratio;
        // Total cost basis stays unchanged on split
        for (const lot of ledger.lots) {
          lot.originalQuantity *= ratio;
          lot.remainingQuantity *= ratio;
          lot.unitCostNative /= ratio;
        }
        break;
      }
    }
  }

  let totalHoldingsValueBase = 0;
  let totalCostBasisBase = 0;
  let totalUnrealizedPnlBase = 0;
  let totalRealizedPnlBase = 0;
  let totalDividendsBase = unattributedDividendsBase;
  let totalDayChangeBase = 0;
  let totalPrevHoldingsValueBase = 0;

  const activeHoldingsDraft: Array<Omit<HoldingPosition, 'weightPct'>> = [];

  for (const ledger of ledgers.values()) {
    const realizedBase = convertCurrency(
      ledger.realizedPnlNative,
      ledger.asset.currency,
      baseCurrency,
      fxMap
    );
    const dividendsBase = convertCurrency(
      ledger.dividendsNative,
      ledger.asset.currency,
      baseCurrency,
      fxMap
    );
    totalRealizedPnlBase += realizedBase;
    totalDividendsBase += dividendsBase;

    if (ledger.shares <= 1e-6) continue;

    const costBasisNative =
      costBasisMethod === 'FIFO'
        ? ledger.lots.reduce((sum, l) => sum + l.remainingQuantity * l.unitCostNative, 0)
        : ledger.wacCostNative;

    const avgCostNative = ledger.shares > EPSILON ? costBasisNative / ledger.shares : 0;
    const marketValueNative = ledger.shares * ledger.asset.current_price;
    const prevValueNative = ledger.shares * (ledger.asset.previous_close || ledger.asset.current_price);

    const costBasisBase = convertCurrency(costBasisNative, ledger.asset.currency, baseCurrency, fxMap);
    const marketValueBase = convertCurrency(marketValueNative, ledger.asset.currency, baseCurrency, fxMap);
    const prevValueBase = convertCurrency(prevValueNative, ledger.asset.currency, baseCurrency, fxMap);

    const unrealizedPnlNative = marketValueNative - costBasisNative;
    const unrealizedPnlBase = marketValueBase - costBasisBase;
    const unrealizedPnlPct = costBasisNative > EPSILON ? (unrealizedPnlNative / costBasisNative) * 100 : 0;

    const dayChangeBase = marketValueBase - prevValueBase;
    const dayChangePct = prevValueBase > EPSILON ? (dayChangeBase / prevValueBase) * 100 : 0;

    const yieldOnCostPct = costBasisNative > EPSILON ? (ledger.dividendsNative / costBasisNative) * 100 : 0;

    totalHoldingsValueBase += marketValueBase;
    totalCostBasisBase += costBasisBase;
    totalUnrealizedPnlBase += unrealizedPnlBase;
    totalDayChangeBase += dayChangeBase;
    totalPrevHoldingsValueBase += prevValueBase;

    activeHoldingsDraft.push({
      asset: ledger.asset,
      shares: ledger.shares,
      avgCostNative,
      costBasisNative,
      costBasisBase,
      marketValueNative,
      marketValueBase,
      unrealizedPnlNative,
      unrealizedPnlBase,
      unrealizedPnlPct,
      realizedPnlNative: ledger.realizedPnlNative,
      realizedPnlBase: realizedBase,
      dividendsNative: ledger.dividendsNative,
      dividendsBase,
      feesBase: convertCurrency(ledger.feesNative, ledger.asset.currency, baseCurrency, fxMap),
      dayChangeBase,
      dayChangePct,
      yieldOnCostPct,
      openLots: ledger.lots.map((l) => ({ ...l })),
    });
  }

  const cashBalances: CashBalance[] = [];
  let totalCashBase = 0;

  for (const [currency, amountNative] of cashNativeMap.entries()) {
    if (Math.abs(amountNative) < 0.01) continue;
    const fxRateToBase = getFxRate(currency, baseCurrency, fxMap);
    const valueBase = amountNative * fxRateToBase;
    totalCashBase += valueBase;
    cashBalances.push({
      currency,
      amountNative,
      fxRateToBase,
      valueBase,
    });
  }

  cashBalances.sort((a, b) => Math.abs(b.valueBase) - Math.abs(a.valueBase));

  const totalNetWorthBase = totalHoldingsValueBase + totalCashBase;
  const holdings: HoldingPosition[] = activeHoldingsDraft
    .map((h) => ({
      ...h,
      weightPct: totalNetWorthBase > EPSILON ? (h.marketValueBase / totalNetWorthBase) * 100 : 0,
    }))
    .sort((a, b) => b.marketValueBase - a.marketValueBase);

  const prevNetWorthBase = totalPrevHoldingsValueBase + totalCashBase;
  const dayChangePct = prevNetWorthBase > EPSILON ? (totalDayChangeBase / prevNetWorthBase) * 100 : 0;

  const closedTradeStats: ClosedTradeStats = {
    count: closedCount,
    wins: closedWins,
    grossProfitBase,
    grossLossBase,
    winRatePct: closedCount > 0 ? (closedWins / closedCount) * 100 : null,
    profitFactor:
      grossLossBase > EPSILON ? grossProfitBase / grossLossBase : grossProfitBase > EPSILON ? null : null,
  };

  return {
    holdings,
    cashBalances,
    totalHoldingsValueBase,
    totalCashBase,
    totalNetWorthBase,
    totalCostBasisBase,
    totalUnrealizedPnlBase,
    totalRealizedPnlBase,
    totalDividendsBase,
    totalFeesBase,
    dayChangeBase: totalDayChangeBase,
    dayChangePct,
    netInvestedBase,
    closedTradeStats,
  };
}
