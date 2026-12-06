import { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, Info } from 'lucide-react';
import { formatPHP, suggestFee } from '../lib/api';

export default function TransactionForm({ summary, settings, onSubmit }) {
  const [entryType, setEntryType] = useState('CASH_IN');
  const [amount, setAmount] = useState('');
  const [fee, setFee] = useState('');
  const [feeTouched, setFeeTouched] = useState(false);
  const [feeChannel, setFeeChannel] = useState('CASH');
  const [customerName, setCustomerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [referenceNo, setReferenceNo] = useState('');
  const [notes, setNotes] = useState('');
  const [isHistorical, setIsHistorical] = useState(false);
  const [includeFeeInProfit, setIncludeFeeInProfit] = useState(false);
  const [customDate, setCustomDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const feeTiers = settings?.fee_tiers || [];

  const handleAmountChange = (val) => {
    setAmount(val);
    setError('');
    if (!feeTouched) {
      const auto = suggestFee(val, feeTiers);
      setFee(auto > 0 ? String(auto) : '');
    }
  };

  const handleTypeSwitch = (nextType) => {
    setEntryType(nextType);
    setError('');
    // Sensible defaults:
    // CASH_IN: customer pays cash (+fee in cash)
    // CASH_OUT: customer sends GCash, fee usually collected in cash / deducted from cash handed out
    setFeeChannel('CASH');
  };

  const preview = useMemo(() => {
    const amt = Number(amount || 0);
    const f = Number(fee || 0);
    const curGcash = summary?.gcash_balance ?? 0;
    const curCash = summary?.cash_balance ?? 0;

    if (!amt || amt <= 0) {
      return null;
    }

    let gcashDelta = 0;
    let cashDelta = 0;

    if (!isHistorical) {
      if (entryType === 'CASH_IN') {
        if (feeChannel === 'GCASH') {
          gcashDelta = -(amt - f);
          cashDelta = amt;
        } else {
          gcashDelta = -amt;
          cashDelta = amt + f;
        }
      } else {
        if (feeChannel === 'GCASH') {
          gcashDelta = amt + f;
          cashDelta = -amt;
        } else {
          gcashDelta = amt;
          cashDelta = -(amt - f);
        }
      }
    }

    return {
      gcashDelta,
      cashDelta,
      nextGcash: curGcash + gcashDelta,
      nextCash: curCash + cashDelta
    };
  }, [amount, fee, entryType, feeChannel, isHistorical, summary]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const amt = Number(amount);
    const f = Number(fee || 0);
    if (!amt || amt <= 0) {
      setError('Enter a valid principal amount.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        entry_type: entryType,
        amount: amt,
        fee: f,
        fee_channel: feeChannel,
        customer_name: customerName,
        mobile_number: mobileNumber,
        reference_no: referenceNo,
        notes,
        skip_balance_impact: isHistorical,
        include_fee_in_profit: isHistorical ? includeFeeInProfit : true,
        ...(isHistorical && customDate ? { created_at: new Date(customDate).toISOString() } : {})
      });
      setAmount('');
      setFee('');
      setFeeTouched(false);
      setCustomerName('');
      setMobileNumber('');
      setReferenceNo('');
      setNotes('');
      setCustomDate('');
      setSuccessMsg(`${entryType === 'CASH_IN' ? 'Cash-In' : 'Cash-Out'} recorded & balances updated.`);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickAmounts = [500, 1000, 2000, 3000, 5000];

  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      {/* Header + Mode Switch */}
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Record Transaction</h2>
          <p className="text-xs text-slate-500">
            Automatically syncs GCash wallet and Cash on Hand
          </p>
        </div>
        <div className="inline-flex rounded-md border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => handleTypeSwitch('CASH_IN')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
              entryType === 'CASH_IN'
                ? 'bg-[#007DFE] text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
            Cash-In
          </button>
          <button
            type="button"
            onClick={() => handleTypeSwitch('CASH_OUT')}
            className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold transition-colors ${
              entryType === 'CASH_OUT'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ArrowDownLeft className="h-3.5 w-3.5" />
            Cash-Out
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-4">
        {/* Explanation banner */}
        <div className="flex items-start gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            {entryType === 'CASH_IN'
              ? 'Customer hands physical cash → You send GCash. Cash on Hand increases, GCash decreases.'
              : 'Customer sends GCash → You hand physical cash. GCash increases, Cash on Hand decreases.'}
          </span>
        </div>

        {/* Quick Amount Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Quick:
          </span>
          {quickAmounts.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => handleAmountChange(String(q))}
              className="font-mono-num rounded-full border border-blue-100 bg-[#F5F9FF] px-3 py-1 text-xs font-semibold text-[#007DFE] transition-colors hover:border-[#007DFE] hover:bg-[#007DFE] hover:text-white"
            >
              ₱{q.toLocaleString()}
            </button>
          ))}
        </div>

        {/* Amount + Fee */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Principal Amount (₱)
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              value={amount}
              onChange={(e) => handleAmountChange(e.target.value)}
              placeholder="0.00"
              className="font-mono-num w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-medium text-slate-700">Service Fee (₱)</label>
              {feeTouched && (
                <button
                  type="button"
                  onClick={() => {
                    setFeeTouched(false);
                    const auto = suggestFee(amount, feeTiers);
                    setFee(auto > 0 ? String(auto) : '');
                  }}
                  className="text-[11px] font-medium text-blue-600 hover:underline"
                >
                  Auto
                </button>
              )}
            </div>
            <input
              type="number"
              step="0.01"
              min="0"
              value={fee}
              onChange={(e) => {
                setFee(e.target.value);
                setFeeTouched(true);
              }}
              placeholder="0.00"
              className="font-mono-num w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Fee Collected Via
            </label>
            <select
              value={feeChannel}
              onChange={(e) => setFeeChannel(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              <option value="CASH">
                {entryType === 'CASH_IN' ? 'Cash (+Fee in Cash)' : 'Cash (Deducted / Cash)'}
              </option>
              <option value="GCASH">
                {entryType === 'CASH_IN' ? 'GCash (Deducted)' : 'GCash (+Fee in GCash)'}
              </option>
            </select>
          </div>
        </div>

        {/* Customer & Reference */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Mobile Number <span className="text-slate-400">(Optional)</span>
            </label>
            <input
              type="text"
              value={mobileNumber}
              onChange={(e) => setMobileNumber(e.target.value)}
              placeholder="09XX XXX XXXX"
              className="font-mono-num w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Customer Name <span className="text-slate-400">(Optional)</span>
            </label>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Juan Dela Cruz"
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              GCash Ref No. <span className="text-slate-400">(Optional)</span>
            </label>
            <input
              type="text"
              value={referenceNo}
              onChange={(e) => setReferenceNo(e.target.value)}
              placeholder="e.g. 901234567"
              className="font-mono-num w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>

        {/* Historical / Prior Record Toggle */}
        <div className="rounded-md border border-slate-200 bg-slate-50 p-3 space-y-2.5">
          <label className="flex cursor-pointer items-start gap-2.5">
            <input
              type="checkbox"
              checked={isHistorical}
              onChange={(e) => setIsHistorical(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-950 focus:ring-slate-900"
            />
            <div>
              <span className="block text-xs font-semibold text-slate-800">
                Prior / Historical Record (Do not change GCash & Cash on Hand)
              </span>
              <span className="block text-[11px] text-slate-500">
                Use this for past Cash-In / Cash-Out entries already reflected in your current balances.
              </span>
            </div>
          </label>

          {isHistorical && (
            <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-2.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-700">
                  Original Date & Time <span className="text-slate-400">(Optional)</span>
                </label>
                <input
                  type="datetime-local"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-slate-900 focus:outline-none"
                />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={includeFeeInProfit}
                    onChange={(e) => setIncludeFeeInProfit(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-slate-300 text-slate-950 focus:ring-slate-900"
                  />
                  <span>Count fee toward Net Profit</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Live Connected Balance Impact Preview */}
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
                      preview.gcashDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'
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
                      preview.cashDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'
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

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-md bg-[#007DFE] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0066E0] disabled:opacity-50"
          >
            {submitting
              ? 'Recording...'
              : `Post ${entryType === 'CASH_IN' ? 'Cash-In' : 'Cash-Out'}`}
          </button>
        </div>
      </form>
    </div>
  );
}
