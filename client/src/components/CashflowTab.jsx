import { useMemo, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, PlusCircle, Receipt, TrendingUp } from 'lucide-react';
import { formatPHP } from '../lib/api';

const MODES = [
  { id: 'CAPITAL_ADD', label: 'Add Capital', icon: PlusCircle },
  { id: 'TRANSFER', label: 'Rebalance', icon: ArrowLeftRight },
  { id: 'OPERATIONAL', label: 'Expense / Draw', icon: Receipt },
  { id: 'OPENING_PROFIT', label: 'Prior Profit', icon: TrendingUp }
];

export default function CashflowTab({ summary, onSubmit }) {
  const [mode, setMode] = useState('CAPITAL_ADD');
  const [targetAccount, setTargetAccount] = useState('GCASH');
  const [direction, setDirection] = useState('CASH_TO_GCASH');
  const [opType, setOpType] = useState('EXPENSE');
  const [amount, setAmount] = useState('');
  const [fee, setFee] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const preview = useMemo(() => {
    const amt = Number(amount || 0);
    const f = Number(fee || 0);
    if (!amt || amt <= 0) return null;

    const curGcash = summary?.gcash_balance ?? 0;
    const curCash = summary?.cash_balance ?? 0;
    let gcashDelta = 0;
    let cashDelta = 0;

    if (mode === 'CAPITAL_ADD') {
      if (targetAccount === 'GCASH') gcashDelta = amt;
      else cashDelta = amt;
    } else if (mode === 'TRANSFER') {
      if (direction === 'CASH_TO_GCASH') {
        cashDelta = -(amt + f);
        gcashDelta = amt;
      } else {
        gcashDelta = -(amt + f);
        cashDelta = amt;
      }
    } else if (mode === 'OPENING_PROFIT') {
      gcashDelta = 0;
      cashDelta = 0;
    } else {
      if (targetAccount === 'GCASH') gcashDelta = -amt;
      else cashDelta = -amt;
    }

    return {
      gcashDelta,
      cashDelta,
      nextGcash: curGcash + gcashDelta,
      nextCash: curCash + cashDelta
    };
  }, [mode, targetAccount, direction, amount, fee, summary]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const amt = Number(amount);
    if (!amt || amt <= 0) {
      setError('Enter a valid amount.');
      return;
    }

    const entryType = mode === 'OPERATIONAL' ? opType : mode;

    setSubmitting(true);
    try {
      await onSubmit({
        entry_type: entryType,
        amount: amt,
        fee: mode === 'TRANSFER' ? Number(fee || 0) : 0,
        target_account: targetAccount,
        direction,
        reference_no: referenceNo,
        notes
      });
      setAmount('');
      setFee('');
      setReferenceNo('');
      setNotes('');
      setSuccessMsg('Cashflow entry recorded & treasury balances updated.');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {/* Left: Cashflow & Operational Input Form */}
      <div className="rounded-lg border border-slate-200 bg-white lg:col-span-2">
        <div className="border-b border-slate-200 p-4">
          <h2 className="text-sm font-semibold text-slate-900">
            Capital, Rebalance & Operational Cashflow
          </h2>
          <p className="text-xs text-slate-500">
            Add capital, move funds between Cash on Hand and GCash, or log operational expenses
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 sm:grid-cols-4">
          {MODES.map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setMode(m.id);
                  setError('');
                }}
                className={`flex items-center justify-center gap-2 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#007DFE] bg-white text-[#007DFE]'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="truncate">{m.label}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          {mode === 'CAPITAL_ADD' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Destination Account
                </label>
                <select
                  value={targetAccount}
                  onChange={(e) => setTargetAccount(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  <option value="GCASH">GCash Wallet (Top-Up / Bank Transfer)</option>
                  <option value="CASH">Cash on Hand (Physical Drawer)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Amount to Add (₱)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="font-mono-num w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode === 'TRANSFER' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Transfer Direction
                </label>
                <select
                  value={direction}
                  onChange={(e) => setDirection(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  <option value="CASH_TO_GCASH">Cash on Hand → GCash</option>
                  <option value="GCASH_TO_CASH">GCash → Cash on Hand</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Transfer Amount (₱)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="font-mono-num w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Transfer Fee (₱) <span className="text-slate-400">(Optional)</span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={fee}
                  onChange={(e) => setFee(e.target.value)}
                  placeholder="0.00"
                  className="font-mono-num w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode === 'OPERATIONAL' && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Entry Classification
                </label>
                <select
                  value={opType}
                  onChange={(e) => setOpType(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  <option value="EXPENSE">Operational Expense</option>
                  <option value="DRAW">Owner Draw / Profit Pull</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Deduct From
                </label>
                <select
                  value={targetAccount}
                  onChange={(e) => setTargetAccount(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                >
                  <option value="CASH">Cash on Hand</option>
                  <option value="GCASH">GCash Wallet</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Amount (₱)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="font-mono-num w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode === 'OPENING_PROFIT' && (
            <div className="space-y-3">
              <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                Records prior net profit earned before using this system. Separate from your current GCash Wallet and Cash on Hand balances (both stay unchanged).
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Prior Net Profit Amount (₱)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="font-mono-num w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Reference / Receipt No. <span className="text-slate-400">(Optional)</span>
              </label>
              <input
                type="text"
                value={referenceNo}
                onChange={(e) => setReferenceNo(e.target.value)}
                placeholder="e.g. Bank Ref / OR#"
                className="font-mono-num w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Description / Remarks
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  mode === 'CAPITAL_ADD'
                    ? 'e.g. Initial float / BPI instapay top-up'
                    : mode === 'TRANSFER'
                    ? 'e.g. 7-Eleven cash-in to replenish GCash'
                    : 'e.g. Promo load, thermal paper, owner draw'
                }
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {preview && (
            <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Projected Balance Impact
              </p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="flex items-center justify-between rounded border border-slate-200 bg-white px-3 py-2">
                  <span className="text-xs font-medium text-slate-600">GCash Wallet</span>
                  <div className="text-right">
                    <span
                      className={`font-mono-num text-xs font-semibold ${
                        preview.gcashDelta > 0
                          ? 'text-emerald-600'
                          : preview.gcashDelta < 0
                          ? 'text-rose-600'
                          : 'text-slate-500'
                      }`}
                    >
                      {formatPHP(preview.gcashDelta, { showSign: true })}
                    </span>
                    <span className="font-mono-num ml-2 text-xs text-slate-400">
                      → {formatPHP(preview.nextGcash)}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded border border-slate-200 bg-white px-3 py-2">
                  <span className="text-xs font-medium text-slate-600">Cash on Hand</span>
                  <div className="text-right">
                    <span
                      className={`font-mono-num text-xs font-semibold ${
                        preview.cashDelta > 0
                          ? 'text-emerald-600'
                          : preview.cashDelta < 0
                          ? 'text-rose-600'
                          : 'text-slate-500'
                      }`}
                    >
                      {formatPHP(preview.cashDelta, { showSign: true })}
                    </span>
                    <span className="font-mono-num ml-2 text-xs text-slate-400">
                      → {formatPHP(preview.nextCash)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {successMsg}
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center rounded-md bg-[#007DFE] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0066E0] disabled:opacity-50"
            >
              {submitting ? 'Recording...' : 'Record Cashflow Entry'}
            </button>
          </div>
        </form>
      </div>

      {/* Right: Operational Summary Card */}
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Period Cashflow Summary
        </h3>
        <div className="mt-4 space-y-3 divide-y divide-slate-100">
          <div className="flex items-center justify-between pt-1">
            <span className="text-xs text-slate-600">Capital Added</span>
            <span className="font-mono-num text-sm font-semibold text-slate-900">
              {formatPHP(summary?.capital_added ?? 0)}
            </span>
          </div>
          <div className="flex items-center justify-between pt-3">
            <span className="text-xs text-slate-600">Gross Service Fees</span>
            <span className="font-mono-num text-sm font-semibold text-emerald-700">
              +{formatPHP(summary?.total_fees ?? 0)}
            </span>
          </div>
          <div className="flex items-center justify-between pt-3">
            <span className="text-xs text-slate-600">Operational Expenses</span>
            <span className="font-mono-num text-sm font-semibold text-rose-600">
              -{formatPHP(summary?.total_expenses ?? 0)}
            </span>
          </div>
          <div className="flex items-center justify-between pt-3">
            <span className="text-xs text-slate-600">Owner Draws</span>
            <span className="font-mono-num text-sm font-semibold text-slate-700">
              -{formatPHP(summary?.total_draws ?? 0)}
            </span>
          </div>
          <div className="flex items-center justify-between pt-3">
            <span className="text-xs font-semibold text-slate-900">Net Operating Profit</span>
            <span
              className={`font-mono-num text-sm font-bold ${
                (summary?.net_profit_period ?? 0) >= 0 ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {formatPHP(summary?.net_profit_period ?? 0, { showSign: true })}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
