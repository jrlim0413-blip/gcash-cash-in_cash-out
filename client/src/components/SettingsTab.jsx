import { useEffect, useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';

export default function SettingsTab({ settings, onSave }) {
  const [businessName, setBusinessName] = useState('');
  const [lowGcash, setLowGcash] = useState('2000');
  const [lowCash, setLowCash] = useState('2000');
  const [feeTiers, setFeeTiers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (settings) {
      setBusinessName(settings.business_name || 'GCash Operations & Treasury');
      setLowGcash(String(settings.low_gcash_threshold ?? '2000'));
      setLowCash(String(settings.low_cash_threshold ?? '2000'));
      setFeeTiers(Array.isArray(settings.fee_tiers) ? settings.fee_tiers : []);
    }
  }, [settings]);

  const handleTierChange = (idx, field, val) => {
    setFeeTiers((prev) =>
      prev.map((t, i) => (i === idx ? { ...t, [field]: Number(val) } : t))
    );
  };

  const addTier = () => {
    const last = feeTiers[feeTiers.length - 1];
    const nextMin = last ? Number(last.max) + 1 : 1;
    setFeeTiers([...feeTiers, { min: nextMin, max: nextMin + 999, fee: 15 }]);
  };

  const removeTier = (idx) => {
    setFeeTiers((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await onSave({
        business_name: businessName,
        low_gcash_threshold: lowGcash,
        low_cash_threshold: lowCash,
        fee_tiers: feeTiers
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="text-sm font-semibold text-slate-900">Treasury Configuration</h2>
        <p className="text-xs text-slate-500">
          Customize your business header and low-balance warning thresholds
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Business / Desk Name
            </label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Low GCash Alert Threshold (₱)
            </label>
            <input
              type="number"
              min="0"
              value={lowGcash}
              onChange={(e) => setLowGcash(e.target.value)}
              className="font-mono-num w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Low Cash on Hand Threshold (₱)
            </label>
            <input
              type="number"
              min="0"
              value={lowCash}
              onChange={(e) => setLowCash(e.target.value)}
              className="font-mono-num w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Auto-Fee Tier Schedule</h2>
            <p className="text-xs text-slate-500">
              Automatically suggests service fees when entering Cash-In or Cash-Out amounts
            </p>
          </div>
          <button
            type="button"
            onClick={addTier}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Tier
          </button>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-3 py-2">Min Amount (₱)</th>
                <th className="px-3 py-2">Max Amount (₱)</th>
                <th className="px-3 py-2">Service Fee (₱)</th>
                <th className="px-3 py-2 text-right">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {feeTiers.map((tier, idx) => (
                <tr key={idx}>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={tier.min}
                      onChange={(e) => handleTierChange(idx, 'min', e.target.value)}
                      className="font-mono-num w-28 rounded border border-slate-200 px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={tier.max}
                      onChange={(e) => handleTierChange(idx, 'max', e.target.value)}
                      className="font-mono-num w-28 rounded border border-slate-200 px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      value={tier.fee}
                      onChange={(e) => handleTierChange(idx, 'fee', e.target.value)}
                      className="font-mono-num w-24 rounded border border-slate-200 px-2 py-1 text-xs font-semibold"
                    />
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => removeTier(idx)}
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
          {saved ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Settings saved.
            </span>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-slate-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </div>
    </form>
  );
}
