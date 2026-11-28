import type {
  AssetClass,
  Currency,
  HoldingPosition,
  RebalancePlan,
  RebalanceRow,
  TargetAllocation,
} from '../types.js';
import { convertCurrency } from './fx.js';
import { ASSET_CLASS_LABELS } from './metrics.js';

const EPS = 1e-6;

export function computeRebalancePlan(params: {
  holdings: HoldingPosition[];
  cashTotalBase: number;
  totalNetWorthBase: number;
  targets: TargetAllocation[];
  mode: 'ASSET_CLASS' | 'ASSET';
  noSellMode: boolean;
  newCashBase: number;
  driftThresholdPct: number;
  feeRatePct?: number;
  fxMap: Record<Currency, number>;
  baseCurrency: Currency;
}): RebalancePlan {
  const {
    holdings,
    cashTotalBase,
    totalNetWorthBase,
    targets,
    mode,
    noSellMode,
    newCashBase,
    driftThresholdPct,
    feeRatePct = 0.05,
    fxMap,
    baseCurrency,
  } = params;

  const safeNewCash = Math.max(0, Number.isFinite(newCashBase) ? newCashBase : 0);
  const projectedTotalBase = Math.max(0, totalNetWorthBase + safeNewCash);
  const targetMap = new Map(
    targets.filter((t) => t.target_type === mode).map((t) => [t.target_key, t.target_weight])
  );

  interface DraftItem {
    key: string;
    label: string;
    assetId?: string;
    symbol?: string;
    currentPriceBase?: number;
    currentValueBase: number;
    targetWeightPct: number;
  }

  const items: DraftItem[] = [];

  if (mode === 'ASSET_CLASS') {
    const classValues = new Map<AssetClass, number>();
    for (const h of holdings) {
      classValues.set(h.asset.asset_class, (classValues.get(h.asset.asset_class) ?? 0) + h.marketValueBase);
    }
    if (cashTotalBase > 0.01) {
      classValues.set('CASH', cashTotalBase);
    }

    const allKeys = new Set<string>([
      ...Array.from(classValues.keys()),
      ...Array.from(targetMap.keys()),
    ]);

    for (const key of allKeys) {
      items.push({
        key,
        label: ASSET_CLASS_LABELS[key as AssetClass] ?? key,
        currentValueBase: classValues.get(key as AssetClass) ?? 0,
        targetWeightPct: targetMap.get(key) ?? 0,
      });
    }
  } else {
    const holdingMap = new Map(holdings.map((h) => [h.asset.id, h]));
    const allAssetIds = new Set<string>([
      ...holdings.map((h) => h.asset.id),
      ...Array.from(targetMap.keys()),
    ]);

    for (const assetId of allAssetIds) {
      const h = holdingMap.get(assetId);
      if (!h && (targetMap.get(assetId) ?? 0) <= 0) continue;
      items.push({
        key: assetId,
        label: h ? h.asset.name : assetId,
        assetId,
        symbol: h?.asset.symbol,
        currentPriceBase: h
          ? convertCurrency(h.asset.current_price, h.asset.currency, baseCurrency, fxMap)
          : undefined,
        currentValueBase: h?.marketValueBase ?? 0,
        targetWeightPct: targetMap.get(assetId) ?? 0,
      });
    }
  }

  const targetWeightSumPct = items.reduce((s, it) => s + it.targetWeightPct, 0);
  const normFactor = targetWeightSumPct > EPS ? 100 / targetWeightSumPct : 0;

  // Calculate raw ideal trades
  const rawDeltas = items.map((item) => {
    const normalizedTargetFrac = (item.targetWeightPct * normFactor) / 100;
    const idealPostValue = projectedTotalBase * normalizedTargetFrac;
    return idealPostValue - item.currentValueBase;
  });

  let finalDeltas = [...rawDeltas];

  if (noSellMode) {
    // Cash-inflow-only allocation: distribute safeNewCash strictly to positive deficits
    // proportional to deficit (water-filling on positive shortfalls so sum(buys) === safeNewCash).
    const deficits = rawDeltas.map((d) => Math.max(0, d));
    const totalDeficit = deficits.reduce((s, d) => s + d, 0);

    if (safeNewCash <= EPS || totalDeficit <= EPS) {
      finalDeltas = items.map(() => 0);
    } else {
      finalDeltas = deficits.map((d) => (d / totalDeficit) * safeNewCash);
    }
  }

  let totalBuyBase = 0;
  let totalSellBase = 0;
  let totalEstimatedFeeBase = 0;

  const rows: RebalanceRow[] = items.map((item, idx) => {
    const currentWeightPct =
      totalNetWorthBase > EPS ? (item.currentValueBase / totalNetWorthBase) * 100 : 0;
    const driftPct = currentWeightPct - item.targetWeightPct;
    const status: RebalanceRow['status'] =
      Math.abs(driftPct) < driftThresholdPct
        ? 'ON_TARGET'
        : driftPct > 0
          ? 'OVERWEIGHT'
          : 'UNDERWEIGHT';

    const tradeDelta = finalDeltas[idx];
    const absTrade = Math.abs(tradeDelta);
    const action: RebalanceRow['action'] =
      absTrade < 1 ? 'HOLD' : tradeDelta > 0 ? 'BUY' : 'SELL';

    if (action === 'BUY') totalBuyBase += tradeDelta;
    if (action === 'SELL') totalSellBase += Math.abs(tradeDelta);

    const estimatedFeeBase =
      action === 'HOLD' || item.key === 'CASH' ? 0 : absTrade * (feeRatePct / 100);
    totalEstimatedFeeBase += estimatedFeeBase;

    const postValueBase = item.currentValueBase + (action === 'HOLD' ? 0 : tradeDelta);
    const postWeightPct =
      projectedTotalBase > EPS ? (postValueBase / projectedTotalBase) * 100 : 0;

    const estimatedShares =
      action !== 'HOLD' && item.currentPriceBase && item.currentPriceBase > EPS
        ? Math.abs(tradeDelta) / item.currentPriceBase
        : null;

    return {
      key: item.key,
      label: item.label,
      assetId: item.assetId,
      symbol: item.symbol,
      currentPriceBase: item.currentPriceBase,
      currentValueBase: item.currentValueBase,
      currentWeightPct,
      targetWeightPct: item.targetWeightPct,
      driftPct,
      status,
      action,
      tradeAmountBase: action === 'HOLD' ? 0 : tradeDelta,
      estimatedShares,
      estimatedFeeBase,
      postValueBase,
      postWeightPct,
    };
  });

  rows.sort((a, b) => Math.abs(b.tradeAmountBase) - Math.abs(a.tradeAmountBase));

  return {
    mode,
    noSellMode,
    totalNetWorthBase,
    newCashBase: safeNewCash,
    projectedTotalBase,
    targetWeightSumPct,
    rows,
    totalBuyBase,
    totalSellBase,
    totalEstimatedFeeBase,
  };
}
