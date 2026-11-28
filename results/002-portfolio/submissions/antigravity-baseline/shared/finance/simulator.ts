import type {
  AssetClass,
  CashBalance,
  Currency,
  DcaProjectionPoint,
  HoldingPosition,
  StressScenario,
  StressTestResult,
} from '../types.js';
import { ASSET_CLASS_LABELS } from './metrics.js';

export const PRESET_STRESS_SCENARIOS: StressScenario[] = [
  {
    id: '2008-gfc',
    name: '2008 全球金融危机',
    description: '全球权益暴跌、避险美债走强、美元避险升值。',
    classShocks: {
      EQUITY: -42,
      ETF: -38,
      FUND: -35,
      BOND: 8,
      COMMODITY: -12,
      CRYPTO: -60,
    },
    fxUsdShockPct: 6,
  },
  {
    id: '2020-covid',
    name: '2020 流动性闪崩',
    description: '短期恐慌抛售，风险资产普跌 25%–35%，黄金温和回调。',
    classShocks: {
      EQUITY: -30,
      ETF: -28,
      FUND: -25,
      BOND: 3,
      COMMODITY: -5,
      CRYPTO: -45,
    },
    fxUsdShockPct: 3,
  },
  {
    id: '2022-rate-hike',
    name: '2022 激进加息科技股杀估值',
    description: '股债双杀，高估值成长股与加密资产承压，大宗商品抗跌。',
    classShocks: {
      EQUITY: -26,
      ETF: -22,
      FUND: -20,
      BOND: -12,
      COMMODITY: 12,
      CRYPTO: -55,
    },
    fxUsdShockPct: 8,
  },
  {
    id: 'cn-bull',
    name: '权益市场温和牛市扩张',
    description: '企业盈利周期修复，风险资产普涨 20%–35%。',
    classShocks: {
      EQUITY: 28,
      ETF: 22,
      FUND: 24,
      BOND: -2,
      COMMODITY: 8,
      CRYPTO: 35,
    },
    fxUsdShockPct: -3,
  },
  {
    id: 'stagflation',
    name: '高通胀滞胀冲击',
    description: '能源与黄金大宗商品领涨，长久期债券与成长股下跌。',
    classShocks: {
      EQUITY: -18,
      ETF: -15,
      FUND: -16,
      BOND: -10,
      COMMODITY: 24,
      CRYPTO: -25,
    },
    fxUsdShockPct: 4,
  },
];

export function runStressTest(params: {
  holdings: HoldingPosition[];
  cashBalances: CashBalance[];
  baseCurrency: Currency;
  classShocks: Partial<Record<AssetClass, number>>;
  fxUsdShockPct: number;
}): StressTestResult {
  const { holdings, cashBalances, baseCurrency, classShocks, fxUsdShockPct } = params;

  const classMap = new Map<AssetClass, { current: number; projected: number }>();

  const addEntry = (cls: AssetClass, current: number, projected: number) => {
    const existing = classMap.get(cls);
    if (existing) {
      existing.current += current;
      existing.projected += projected;
    } else {
      classMap.set(cls, { current, projected });
    }
  };

  for (const h of holdings) {
    const shockPct = classShocks[h.asset.asset_class] ?? 0;
    const fxMult =
      baseCurrency !== 'USD' && h.asset.currency === 'USD'
        ? 1 + fxUsdShockPct / 100
        : baseCurrency === 'USD' && h.asset.currency !== 'USD'
          ? 1 - fxUsdShockPct / 100
          : 1;

    const projected = h.marketValueBase * (1 + shockPct / 100) * fxMult;
    addEntry(h.asset.asset_class, h.marketValueBase, projected);
  }

  for (const cash of cashBalances) {
    const fxMult =
      baseCurrency !== 'USD' && cash.currency === 'USD'
        ? 1 + fxUsdShockPct / 100
        : baseCurrency === 'USD' && cash.currency !== 'USD'
          ? 1 - fxUsdShockPct / 100
          : 1;
    addEntry('CASH', cash.valueBase, cash.valueBase * fxMult);
  }

  let baselineNavBase = 0;
  let projectedNavBase = 0;

  const breakdown = Array.from(classMap.entries()).map(([assetClass, val]) => {
    baselineNavBase += val.current;
    projectedNavBase += val.projected;
    return {
      assetClass,
      label: ASSET_CLASS_LABELS[assetClass] ?? assetClass,
      currentValueBase: val.current,
      projectedValueBase: val.projected,
      deltaBase: val.projected - val.current,
    };
  });

  breakdown.sort((a, b) => Math.abs(b.deltaBase) - Math.abs(a.deltaBase));

  const deltaBase = projectedNavBase - baselineNavBase;
  const deltaPct = baselineNavBase > 0 ? (deltaBase / baselineNavBase) * 100 : 0;

  return {
    baselineNavBase,
    projectedNavBase,
    deltaBase,
    deltaPct,
    breakdown,
  };
}

export function runDcaProjection(params: {
  initialAmount: number;
  monthlyContribution: number;
  annualReturnPct: number;
  years: number;
}): DcaProjectionPoint[] {
  const { initialAmount, monthlyContribution, annualReturnPct, years } = params;
  const clampedYears = Math.max(1, Math.min(40, Math.round(years)));

  const simulatePath = (annPct: number, year: number): number => {
    const rMonthly = Math.pow(1 + annPct / 100, 1 / 12) - 1;
    let balance = initialAmount;
    for (let m = 0; m < year * 12; m++) {
      balance = balance * (1 + rMonthly) + monthlyContribution;
    }
    return balance;
  };

  const points: DcaProjectionPoint[] = [
    {
      year: 0,
      principal: initialAmount,
      conservative: initialAmount,
      base: initialAmount,
      optimistic: initialAmount,
    },
  ];

  for (let y = 1; y <= clampedYears; y++) {
    points.push({
      year: y,
      principal: initialAmount + monthlyContribution * 12 * y,
      conservative: simulatePath(Math.max(-50, annualReturnPct - 3), y),
      base: simulatePath(annualReturnPct, y),
      optimistic: simulatePath(annualReturnPct + 3, y),
    });
  }

  return points;
}
