import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { usePortfolio } from '../../context/PortfolioContext';
import { formatCompactCurrency, formatCurrency, formatPercent, getHeatmapCellStyle } from '../../lib/format';

export const DrawdownChart: React.FC = () => {
  const { overview, settings } = usePortfolio();
  const data = overview?.drawdownSeries ?? [];
  const isDark = settings.theme === 'dark';

  const chartData =
    data.length > 260 ? data.filter((_, i) => i % 2 === 0 || i === data.length - 1) : data;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">历史水下回撤曲线</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            反映组合净值相对历史最高点（High-Water Mark）的回撤深度
          </p>
        </div>
        {overview && (
          <div className="num rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            最大回撤 {overview.riskMetrics.maxDrawdownPct.toFixed(2)}%
          </div>
        )}
      </div>

      {chartData.length === 0 ? (
        <div className="flex h-[240px] items-center justify-center text-xs text-slate-400">
          暂无回撤数据
        </div>
      ) : (
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={chartData} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="ddFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#EF4444" stopOpacity={0.08} />
                  <stop offset="95%" stopColor="#EF4444" stopOpacity={0.32} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? '#1E293B' : '#E5E7EB'}
              />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#6B7280' }}
                tickLine={false}
                axisLine={false}
                minTickGap={36}
              />
              <YAxis
                tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#6B7280' }}
                tickLine={false}
                axisLine={false}
                width={48}
                tickFormatter={(v: number) => `${v.toFixed(0)}%`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                  borderColor: isDark ? '#1E293B' : '#E5E7EB',
                  borderRadius: 10,
                  fontSize: 12,
                }}
                formatter={(val: number) => [formatPercent(val), '回撤幅度']}
              />
              <Area
                type="monotone"
                dataKey="drawdownPct"
                stroke="#EF4444"
                strokeWidth={1.8}
                fill="url(#ddFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export const MonthlyHeatmap: React.FC = () => {
  const { overview, settings } = usePortfolio();
  const rows = overview?.monthlyReturns ?? [];
  const isDark = settings.theme === 'dark';

  const months = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">月度收益热力矩阵</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            按日历年月统计的时间加权收益率（%），色彩随收益幅度和涨跌偏好动态映射
          </p>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="py-12 text-center text-xs text-slate-400">暂无月度收益数据</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-separate border-spacing-1 text-center text-xs">
            <thead>
              <tr className="text-slate-500 dark:text-slate-400">
                <th className="px-2 py-1.5 text-left font-medium">年份</th>
                {months.map((m) => (
                  <th key={m} className="px-1.5 py-1.5 font-medium">
                    {m}
                  </th>
                ))}
                <th className="px-2 py-1.5 font-semibold">全年累计</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.year}>
                  <td className="num px-2 py-2 text-left font-bold text-slate-800 dark:text-slate-200">
                    {r.year}
                  </td>
                  {r.months.map((val, idx) => {
                    const style = getHeatmapCellStyle(val, settings.colorConvention, isDark);
                    return (
                      <td
                        key={idx}
                        style={style}
                        className="num rounded-md px-1.5 py-2 text-[11px] font-medium"
                      >
                        {val === null ? '—' : `${val > 0 ? '+' : ''}${val.toFixed(1)}%`}
                      </td>
                    );
                  })}
                  <td
                    style={getHeatmapCellStyle(r.ytd, settings.colorConvention, isDark)}
                    className="num rounded-md px-2 py-2 font-bold"
                  >
                    {r.ytd === null ? '—' : `${r.ytd > 0 ? '+' : ''}${r.ytd.toFixed(1)}%`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export const DividendChart: React.FC = () => {
  const { overview, settings } = usePortfolio();
  const data = overview?.dividendSeries ?? [];
  const isDark = settings.theme === 'dark';

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-[#111827]">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">月度股息现金流</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            折合为 {settings.baseCurrency} 的历史实际到账股息与派息分布
          </p>
        </div>
        {overview && (
          <div className="num rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            累计 {formatCurrency(overview.kpis.dividendsBase, settings.baseCurrency, { privacy: settings.privacyMode })}
          </div>
        )}
      </div>

      {data.length === 0 ? (
        <div className="flex h-[240px] items-center justify-center text-xs text-slate-400">
          暂无分红记录
        </div>
      ) : (
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? '#1E293B' : '#E5E7EB'}
              />
              <XAxis
                dataKey="month"
                tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#6B7280' }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                tick={{ fontSize: 11, fill: isDark ? '#94A3B8' : '#6B7280' }}
                tickLine={false}
                axisLine={false}
                width={56}
                tickFormatter={(v: number) =>
                  settings.privacyMode
                    ? '•••'
                    : formatCompactCurrency(v, settings.baseCurrency, false)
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
                  formatCurrency(val, settings.baseCurrency, { privacy: settings.privacyMode }),
                  '月度分红',
                ]}
              />
              <Bar dataKey="amountBase" fill="#10B981" radius={[6, 6, 0, 0]} maxBarSize={42} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
