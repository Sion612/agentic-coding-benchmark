import React, { useMemo, useState } from 'react';
import { Plus, ShieldAlert, Sparkles, Trash2 } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  PRESET_STRESS_SCENARIOS,
  runDcaProjection,
  runStressTest,
} from '../../shared/finance/simulator';
import { usePortfolio } from '../context/PortfolioContext';
import { api } from '../lib/api';
import {
  ASSET_CLASS_NAMES,
  MARKET_NAMES,
  formatCompactCurrency,
  formatCurrency,
  formatPercent,
  formatPrice,
  getPnlColorClass,
} from '../lib/format';
import type { AssetClass, Currency, Market } from '../../shared/types';

export const WatchlistSimulatorPage: React.FC = () => {
  const { overview, watchlist, settings, refreshAll, openTxModal, toast } = usePortfolio();
  const [tab, setTab] = useState<'watchlist' | 'stress' | 'dca'>('watchlist');

  // Watchlist quick-add form
  const [symbol, setSymbol] = useState('');
  const [name, setName] = useState('');
  const [market, setMarket] = useState<Market>('US');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [curPrice, setCurPrice] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [notes, setNotes] = useState('');

  // Stress test state
  const [classShocks, setClassShocks] = useState<Partial<Record<AssetClass, number>>>({
    EQUITY: -25,
    ETF: -20,
    FUND: -15,
    BOND: 4,
    COMMODITY: 6,
    CRYPTO: -40,
  });
  const [fxUsdShockPct, setFxUsdShockPct] = useState<number>(0);

  // DCA projection state
  const [monthlyDca, setMonthlyDca] = useState<number>(10000);
  const [annualReturn, setAnnualReturn] = useState<number>(9.5);
  const [years, setYears] = useState<number>(15);

  const isDark = settings.theme === 'dark';
  const ccy = settings.baseCurrency;
  const priv = settings.privacyMode;
  const conv = settings.colorConvention;

  const stressResult = useMemo(() => {
    if (!overview) return null;
    return runStressTest({
      holdings: overview.holdings,
      cashBalances: overview.cashBalances,
      baseCurrency: ccy,
      classShocks,
      fxUsdShockPct,
    });
  }, [overview, ccy, classShocks, fxUsdShockPct]);

  const dcaData = useMemo(
    () =>
      runDcaProjection({
        initialAmount: overview?.kpis.totalNetWorthBase ?? 0,
        monthlyContribution: monthlyDca,
        annualReturnPct: annualReturn,
        years,
      }),
    [overview?.kpis.totalNetWorthBase, monthlyDca, annualReturn, years]
  );

  const handleAddWatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!symbol.trim() || !name.trim()) return;
    try {
      await api.createWatchlistItem({
        symbol: symbol.trim().toUpperCase(),
        name: name.trim(),
        market,
        currency,
        current_price: Number(curPrice) || 0,
        target_price: Number(targetPrice) || 0,
        notes: notes.trim(),
      });
      setSymbol('');
      setName('');
      setCurPrice('');
      setTargetPrice('');
      setNotes('');
      await refreshAll();
      toast('已加入自选观察池');
    } catch (err) {
      toast(err instanceof Error ? err.message : '添加失败', 'error');
    }
  };

  const handleDeleteWatch = async (id: string) => {
    try {
      await api.deleteWatchlistItem(id);
      await refreshAll();
      toast('已移除自选标的');
    } catch (err) {
      toast(err instanceof Error ? err.message : '删除失败', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation tabs */}
      <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
        {[
          { id: 'watchlist', label: '自选观察池与击球区' },
          { id: 'stress', label: '极端行情压力测试' },
          { id: 'dca', label: '长期定投复利推演' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setTab(item.id as typeof tab)}
            className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
              tab === item.id
                ? 'bg-slate-900 text-white dark:bg-sky-500 dark:text-slate-950'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Watchlist */}
      {tab === 'watchlist' && (
        <div className="space-y-5">
          <form
            onSubmit={handleAddWatch}
            className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:grid-cols-7 dark:border-slate-800 dark:bg-[#111827]"
          >
            <input
              placeholder="代码 (如 TSM)"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              required
              className="mono rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              placeholder="标的名称"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <select
              value={market}
              onChange={(e) => {
                const m = e.target.value as Market;
                setMarket(m);
                setCurrency(m === 'CN' ? 'CNY' : m === 'HK' ? 'HKD' : 'USD');
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {(Object.keys(MARKET_NAMES) as Market[]).map((m) => (
                <option key={m} value={m}>
                  {MARKET_NAMES[m]}
                </option>
              ))}
            </select>
            <input
              type="number"
              step="any"
              placeholder="现价"
              value={curPrice}
              onChange={(e) => setCurPrice(e.target.value)}
              className="num rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="number"
              step="any"
              placeholder="目标买点价格"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              className="num rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              placeholder="跟踪备注..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 dark:bg-sky-500 dark:text-slate-950"
            >
              <Plus className="h-3.5 w-3.5" />
              加入观察
            </button>
          </form>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {watchlist.map((item) => {
              const gapPct =
                item.target_price > 0 && item.current_price > 0
                  ? ((item.current_price - item.target_price) / item.target_price) * 100
                  : null;
              const inZone = gapPct !== null && gapPct <= 0;

              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111827]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">
                          {item.name}
                        </span>
                        <span className="mono rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {item.symbol}
                        </span>
                        {inZone && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                            <Sparkles className="h-3 w-3" />
                            已进入击球区
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                        {item.notes || '暂无研究备注'}
                      </p>
                    </div>

                    <button
                      onClick={() => void handleDeleteWatch(item.id)}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="flex gap-5 text-xs">
                      <div>
                        <span className="text-slate-400">当前参考价：</span>
                        <span className="num font-semibold text-slate-900 dark:text-white">
                          {formatPrice(item.current_price, item.currency)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400">目标买点：</span>
                        <span className="num font-semibold text-blue-600 dark:text-sky-400">
                          {formatPrice(item.target_price, item.currency)}
                        </span>
                      </div>
                      {gapPct !== null && (
                        <div className="num text-slate-500">
                          距买点 {gapPct > 0 ? `+${gapPct.toFixed(1)}%` : `${gapPct.toFixed(1)}%`}
                        </div>
                      )}
                    </div>

                    <button
                      onClick={() =>
                        openTxModal({
                          type: 'BUY',
                          symbol: item.symbol,
                          name: item.name,
                          currency: item.currency,
                          price: item.current_price,
                        })
                      }
                      className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-sky-500 dark:text-slate-950"
                    >
                      立即建仓
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Stress Testing */}
      {tab === 'stress' && stressResult && (
        <div className="space-y-6">
          {/* Presets */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {PRESET_STRESS_SCENARIOS.map((sc) => (
              <button
                key={sc.id}
                onClick={() => {
                  setClassShocks(sc.classShocks);
                  setFxUsdShockPct(sc.fxUsdShockPct);
                }}
                className="flex flex-col rounded-xl border border-slate-200/80 bg-white p-3.5 text-left transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-[#111827] dark:hover:border-sky-500"
              >
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                  <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
                  <span>{sc.name}</span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {sc.description}
                </p>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Sliders */}
            <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-5 dark:border-slate-800 dark:bg-[#111827]">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                自定义资产类别与汇率冲击幅度
              </h3>

              {(['EQUITY', 'ETF', 'FUND', 'BOND', 'COMMODITY', 'CRYPTO'] as AssetClass[]).map(
                (cls) => {
                  const val = classShocks[cls] ?? 0;
                  return (
                    <div key={cls} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {ASSET_CLASS_NAMES[cls]}
                        </span>
                        <span className={`num font-semibold ${getPnlColorClass(val, conv)}`}>
                          {val > 0 ? `+${val}%` : `${val}%`}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="-70"
                        max="60"
                        step="1"
                        value={val}
                        onChange={(e) =>
                          setClassShocks((prev) => ({ ...prev, [cls]: Number(e.target.value) }))
                        }
                        className="w-full accent-blue-600"
                      />
                    </div>
                  );
                }
              )}

              <div className="space-y-1 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    美元汇率相对变化
                  </span>
                  <span className="num font-semibold text-slate-900 dark:text-white">
                    {fxUsdShockPct > 0 ? `+${fxUsdShockPct}%` : `${fxUsdShockPct}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min="-20"
                  max="20"
                  step="1"
                  value={fxUsdShockPct}
                  onChange={(e) => setFxUsdShockPct(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>
            </div>

            {/* Result Panel */}
            <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-[#111827]">
              <div className="grid grid-cols-3 gap-4">
                <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">当前组合净值</div>
                  <div className="num mt-1 text-base font-bold text-slate-900 dark:text-white">
                    {formatCurrency(stressResult.baselineNavBase, ccy, { privacy: priv })}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">情景冲击后净值</div>
                  <div className="num mt-1 text-base font-bold text-slate-900 dark:text-white">
                    {formatCurrency(stressResult.projectedNavBase, ccy, { privacy: priv })}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/50">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">预计净值变动</div>
                  <div className={`num mt-1 text-base font-bold ${getPnlColorClass(stressResult.deltaBase, conv)}`}>
                    {formatPercent(stressResult.deltaPct)}
                  </div>
                  <div className={`num text-[11px] ${getPnlColorClass(stressResult.deltaBase, conv)}`}>
                    {formatCurrency(stressResult.deltaBase, ccy, { signed: true, privacy: priv })}
                  </div>
                </div>
              </div>

              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={stressResult.breakdown} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={isDark ? '#1E293B' : '#E5E7EB'}
                    />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#6B7280' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#6B7280' }}
                      axisLine={false}
                      tickLine={false}
                      width={64}
                      tickFormatter={(v: number) =>
                        priv ? '•••' : formatCompactCurrency(v, ccy, false)
                      }
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                        borderColor: isDark ? '#1E293B' : '#E5E7EB',
                        borderRadius: 10,
                        fontSize: 12,
                      }}
                      formatter={(val: number) => [
                        formatCurrency(val, ccy, { signed: true, privacy: priv }),
                        '情景损益贡献',
                      ]}
                    />
                    <Bar dataKey="deltaBase" radius={[6, 6, 0, 0]} maxBarSize={48}>
                      {stressResult.breakdown.map((entry) => (
                        <Cell
                          key={entry.assetClass}
                          fill={entry.deltaBase >= 0 ? '#10B981' : '#EF4444'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: DCA Compounding */}
      {tab === 'dca' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-4 dark:border-slate-800 dark:bg-[#111827]">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              定投复利参数设定
            </h3>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-500">当前初始本金</span>
                <span className="num font-semibold">
                  {formatCurrency(overview?.kpis.totalNetWorthBase ?? 0, ccy, { privacy: priv })}
                </span>
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300">每月定投金额 ({ccy})</span>
                <span className="num font-bold text-blue-600 dark:text-sky-400">
                  {formatCurrency(monthlyDca, ccy, { privacy: priv })}
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="100000"
                step="1000"
                value={monthlyDca}
                onChange={(e) => setMonthlyDca(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300">预期年化收益率</span>
                <span className="num font-bold text-slate-900 dark:text-white">
                  {annualReturn.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min="2"
                max="20"
                step="0.5"
                value={annualReturn}
                onChange={(e) => setAnnualReturn(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300">投资周期（年）</span>
                <span className="num font-bold text-slate-900 dark:text-white">{years} 年</span>
              </div>
              <input
                type="range"
                min="3"
                max="30"
                step="1"
                value={years}
                onChange={(e) => setYears(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>

            {dcaData.length > 0 && (
              <div className="space-y-2 rounded-xl bg-slate-50 p-4 text-xs dark:bg-slate-800/50">
                <div className="flex justify-between">
                  <span className="text-slate-500">第 {years} 年末累计投入本金</span>
                  <span className="num font-semibold">
                    {formatCurrency(dcaData[dcaData.length - 1].principal, ccy, { privacy: priv })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">中性情景终值 ({annualReturn.toFixed(1)}%)</span>
                  <span className="num font-bold text-blue-600 dark:text-sky-400">
                    {formatCurrency(dcaData[dcaData.length - 1].base, ccy, { privacy: priv })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">乐观情景终值 ({(annualReturn + 3).toFixed(1)}%)</span>
                  <span className="num font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(dcaData[dcaData.length - 1].optimistic, ccy, { privacy: priv })}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:col-span-8 dark:border-slate-800 dark:bg-[#111827]">
            <h3 className="mb-4 text-sm font-semibold text-slate-900 dark:text-white">
              未来 {years} 年资产复利增长路径（保守 / 基准 / 乐观情景）
            </h3>
            <div className="h-[340px] w-full">
              <ResponsiveContainer width="100%" height={340}>
                <AreaChart data={dcaData} margin={{ top: 10, right: 16, left: 4, bottom: 0 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={isDark ? '#1E293B' : '#E5E7EB'}
                  />
                  <XAxis
                    dataKey="year"
                    tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#6B7280' }}
                    tickFormatter={(y: number) => `第${y}年`}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#6B7280' }}
                    axisLine={false}
                    tickLine={false}
                    width={70}
                    tickFormatter={(v: number) =>
                      priv ? '•••' : formatCompactCurrency(v, ccy, false)
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                      borderColor: isDark ? '#1E293B' : '#E5E7EB',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                    labelFormatter={(y: number) => `第 ${y} 年末`}
                    formatter={(val: number, key: string) => [
                      formatCurrency(val, ccy, { privacy: priv }),
                      key === 'optimistic'
                        ? '乐观情景'
                        : key === 'base'
                          ? '基准预期'
                          : key === 'conservative'
                            ? '保守情景'
                            : '累计投入本金',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="optimistic"
                    stroke="#10B981"
                    fill="#10B981"
                    fillOpacity={0.08}
                    strokeWidth={1.6}
                  />
                  <Area
                    type="monotone"
                    dataKey="base"
                    stroke="#2563EB"
                    fill="#2563EB"
                    fillOpacity={0.14}
                    strokeWidth={2.4}
                  />
                  <Area
                    type="monotone"
                    dataKey="conservative"
                    stroke="#F59E0B"
                    fill="none"
                    strokeWidth={1.6}
                  />
                  <Area
                    type="monotone"
                    dataKey="principal"
                    stroke="#64748B"
                    fill="none"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
