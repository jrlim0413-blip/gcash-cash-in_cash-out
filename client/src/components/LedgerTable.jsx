import { useState } from 'react';
import { Download, Search, Trash2 } from 'lucide-react';
import { formatDateTime, formatPHP } from '../lib/api';

const TYPE_BADGES = {
  CASH_IN: { label: 'Cash-In', cls: 'border-blue-200 bg-blue-50 text-blue-700' },
  CASH_OUT: { label: 'Cash-Out', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' },
  CAPITAL_ADD: { label: 'Capital Add', cls: 'border-slate-300 bg-slate-100 text-slate-800' },
  TRANSFER: { label: 'Rebalance', cls: 'border-indigo-200 bg-indigo-50 text-indigo-700' },
  EXPENSE: { label: 'Expense', cls: 'border-rose-200 bg-rose-50 text-rose-700' },
  DRAW: { label: 'Owner Draw', cls: 'border-amber-200 bg-amber-50 text-amber-700' },
  OPENING_PROFIT: { label: 'Prior Profit', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700' }
};

export default function LedgerTable({
  entries,
  typeFilter,
  onTypeFilterChange,
  search,
  onSearchChange,
  onDelete,
  title = 'Ledger & Audit Trail',
  showFilters = true
}) {
  const [confirmId, setConfirmId] = useState(null);

  const exportCsv = () => {
    const headers = [
      'ID',
      'Timestamp',
      'Type',
      'Amount',
      'Fee',
      'GCash Delta',
      'Cash Delta',
      'GCash Balance After',
      'Cash Balance After',
      'Customer',
      'Mobile',
      'Reference',
      'Notes'
    ];
    const rows = entries.map((e) => [
      e.id,
      e.created_at,
      e.entry_type,
      e.amount,
      e.fee,
      e.gcash_delta,
      e.cash_delta,
      e.gcash_balance_after,
      e.cash_balance_after,
      `"${(e.customer_name || '').replace(/"/g, '""')}"`,
      `"${(e.mobile_number || '').replace(/"/g, '""')}"`,
      `"${(e.reference_no || '').replace(/"/g, '""')}"`,
      `"${(e.notes || '').replace(/"/g, '""')}"`
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gcash-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-blue-100/90 bg-white">
      <div className="flex flex-col gap-3 border-b border-slate-200/80 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500">
            Showing {entries.length} {entries.length === 1 ? 'record' : 'records'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {showFilters && (
            <>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder="Search name, ref, mobile..."
                  className="w-48 rounded-md border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(e) => onTypeFilterChange(e.target.value)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
              >
                <option value="ALL">All Types</option>
                <option value="CASH_IN">Cash-In</option>
                <option value="CASH_OUT">Cash-Out</option>
                <option value="CAPITAL_ADD">Capital Add</option>
                <option value="TRANSFER">Rebalance</option>
                <option value="EXPENSE">Expense</option>
                <option value="DRAW">Owner Draw</option>
                <option value="OPENING_PROFIT">Prior Profit</option>
              </select>
            </>
          )}

          <button
            type="button"
            onClick={exportCsv}
            disabled={entries.length === 0}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-blue-100/80 bg-[#F5F9FF] text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <th className="px-4 py-2.5">Date / Time</th>
              <th className="px-4 py-2.5">Type</th>
              <th className="px-4 py-2.5">Details</th>
              <th className="px-4 py-2.5 text-right">Principal</th>
              <th className="px-4 py-2.5 text-right">Fee</th>
              <th className="px-4 py-2.5 text-right">GCash Δ</th>
              <th className="px-4 py-2.5 text-right">Cash Δ</th>
              <th className="px-4 py-2.5 text-right">GCash Bal</th>
              <th className="px-4 py-2.5 text-right">Cash Bal</th>
              <th className="px-4 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {entries.length === 0 ? (
              <tr>
                <td colSpan={10} className="px-4 py-10 text-center text-xs text-slate-400">
                  No ledger entries found. Record a transaction or add capital to get started.
                </td>
              </tr>
            ) : (
              entries.map((row) => {
                const { date, time } = formatDateTime(row.created_at);
                const badge = TYPE_BADGES[row.entry_type] || {
                  label: row.entry_type,
                  cls: 'border-slate-200 bg-slate-100 text-slate-700'
                };
                const details = [
                  row.customer_name,
                  row.mobile_number,
                  row.reference_no ? `Ref: ${row.reference_no}` : '',
                  row.notes
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <tr key={row.id} className="transition-colors hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-2.5 text-slate-600">
                      <div className="font-medium text-slate-800">{date}</div>
                      <div className="font-mono-num text-[11px] text-slate-400">{time}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        {row.category === 'HISTORICAL' && (
                          <span className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 text-[10px] font-medium text-slate-500">
                            Prior
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="max-w-[220px] truncate px-4 py-2.5 text-slate-600" title={details}>
                      {details || <span className="text-slate-300">—</span>}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-2.5 text-right font-medium text-slate-900">
                      {formatPHP(row.amount)}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-2.5 text-right text-slate-600">
                      {row.fee > 0 ? formatPHP(row.fee) : '—'}
                    </td>
                    <td
                      className={`font-mono-num whitespace-nowrap px-4 py-2.5 text-right font-medium ${
                        row.gcash_delta > 0
                          ? 'text-emerald-600'
                          : row.gcash_delta < 0
                          ? 'text-rose-600'
                          : 'text-slate-300'
                      }`}
                    >
                      {row.gcash_delta !== 0
                        ? formatPHP(row.gcash_delta, { showSign: true })
                        : '—'}
                    </td>
                    <td
                      className={`font-mono-num whitespace-nowrap px-4 py-2.5 text-right font-medium ${
                        row.cash_delta > 0
                          ? 'text-emerald-600'
                          : row.cash_delta < 0
                          ? 'text-rose-600'
                          : 'text-slate-300'
                      }`}
                    >
                      {row.cash_delta !== 0
                        ? formatPHP(row.cash_delta, { showSign: true })
                        : '—'}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-2.5 text-right text-slate-700">
                      {formatPHP(row.gcash_balance_after)}
                    </td>
                    <td className="font-mono-num whitespace-nowrap px-4 py-2.5 text-right text-slate-700">
                      {formatPHP(row.cash_balance_after)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right">
                      {confirmId === row.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDelete(row.id);
                              setConfirmId(null);
                            }}
                            className="rounded bg-rose-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                          >
                            Void
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmId(null)}
                            className="rounded border border-slate-200 px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmId(row.id)}
                          title="Void / Delete entry"
                          className="rounded p-1 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
