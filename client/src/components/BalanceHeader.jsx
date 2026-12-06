import { AlertTriangle, Banknote, Landmark, TrendingUp, Wallet } from 'lucide-react';
import { formatPHP } from '../lib/api';

export default function BalanceHeader({ summary, settings }) {
  const gcash = summary?.gcash_balance ?? 0;
  const cash = summary?.cash_balance ?? 0;
  const totalFloat = summary?.total_float ?? 0;
  const netProfit = summary?.net_profit_period ?? 0;
  const allTimeProfit = summary?.net_profit_all_time ?? 0;

  const lowGcash = Number(settings?.low_gcash_threshold ?? 2000);
  const lowCash = Number(settings?.low_cash_threshold ?? 2000);

  const gcashPct = totalFloat > 0 ? Math.round((gcash / totalFloat) * 100) : 50;
  const cashPct = totalFloat > 0 ? 100 - gcashPct : 50;

  return (
    <section className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {/* GCash Wallet */}
        <div className="rounded-xl border border-blue-200/80 border-t-2 border-t-[#007DFE] bg-white p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EBF4FF] text-[#007DFE]">
                <Wallet className="h-4 w-4" />
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-[#007DFE]">
                GCash Wallet
              </span>
            </div>
            {gcash < lowGcash && (
              <span
                title={`Below threshold (${formatPHP(lowGcash)})`}
                className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700"
              >
                <AlertTriangle className="h-3 w-3" />
                Low
              </span>
            )}
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="font-mono-num text-2xl font-semibold tracking-tight text-slate-950">
              {formatPHP(gcash)}
            </p>
            <span className="font-mono-num text-xs font-medium text-slate-400">
              {gcashPct}%
            </span>
          </div>
          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-[#007DFE] transition-all duration-300"
              style={{ width: `${gcashPct}%` }}
            />
          </div>
        </div>

        {/* Cash on Hand */}
        <div className="rounded-xl border border-blue-100/90 bg-white p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <Banknote className="h-4 w-4" />
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Cash on Hand
              </span>
            </div>
            {cash < lowCash && (
              <span
                title={`Below threshold (${formatPHP(lowCash)})`}
                className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700"
              >
                <AlertTriangle className="h-3 w-3" />
                Low
              </span>
            )}
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <p className="font-mono-num text-2xl font-semibold tracking-tight text-slate-950">
              {formatPHP(cash)}
            </p>
            <span className="font-mono-num text-xs font-medium text-slate-400">
              {cashPct}%
            </span>
          </div>
          <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{ width: `${cashPct}%` }}
            />
          </div>
        </div>

        {/* Total Liquid Float */}
        <div className="rounded-xl border border-blue-100/90 bg-white p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F9FF] text-[#007DFE]">
                <Landmark className="h-4 w-4" />
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Combined Float
              </span>
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              GCash + Cash
            </span>
          </div>
          <p className="font-mono-num mt-3 text-2xl font-semibold tracking-tight text-slate-950">
            {formatPHP(totalFloat)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Capital Added:{' '}
            <span className="font-mono-num font-medium text-slate-700">
              {formatPHP(summary?.all_time_capital ?? 0)}
            </span>
          </p>
        </div>

        {/* Net Profit */}
        <div className="rounded-xl border border-blue-100/90 bg-white p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#007DFE] text-white">
                <TrendingUp className="h-4 w-4" />
              </span>
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Net Profit
              </span>
            </div>
            <span className="rounded-full bg-[#EBF4FF] px-2 py-0.5 text-[10px] font-bold uppercase text-[#007DFE]">
              {summary?.period || 'today'}
            </span>
          </div>
          <p
            className={`font-mono-num mt-3 text-2xl font-semibold tracking-tight ${
              netProfit >= 0 ? 'text-emerald-700' : 'text-rose-600'
            }`}
          >
            {formatPHP(netProfit, { showSign: true })}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            All-Time Net:{' '}
            <span className="font-mono-num font-medium text-slate-700">
              {formatPHP(allTimeProfit)}
            </span>
          </p>
        </div>
      </div>
    </section>
  );
}
