import { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Settings,
  WalletCards
} from 'lucide-react';
import { api, clearAuthToken, formatPHP, getAuthToken } from './lib/api';
import BalanceHeader from './components/BalanceHeader';
import TransactionForm from './components/TransactionForm';
import CashflowTab from './components/CashflowTab';
import LedgerTable from './components/LedgerTable';
import SettingsTab from './components/SettingsTab';
import LoginScreen from './components/LoginScreen';

const TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'transactions', label: 'Cash-In / Out', icon: ArrowLeftRight },
  { id: 'cashflow', label: 'Cashflow & Ops', icon: WalletCards },
  { id: 'settings', label: 'Settings', icon: Settings }
];

const PERIODS = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: '7D' },
  { id: '30d', label: '30D' },
  { id: 'all', label: 'All Time' }
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [user, setUser] = useState(null);

  const [activeTab, setActiveTab] = useState('overview');
  const [period, setPeriod] = useState('today');
  const [summary, setSummary] = useState(null);
  const [entries, setEntries] = useState([]);
  const [settings, setSettings] = useState(null);
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const status = await api.getAuthStatus();
        setNeedsSetup(Boolean(status.needsSetup));
        if (!status.needsSetup && getAuthToken()) {
          const me = await api.getMe();
          setUser(me.user);
        }
      } catch (err) {
        setError(err.message || 'Unable to reach auth service.');
      } finally {
        setAuthReady(true);
      }
    };
    checkAuth();

    const onUnauthorized = () => {
      setUser(null);
    };
    window.addEventListener('treasury:unauthorized', onUnauthorized);
    return () => window.removeEventListener('treasury:unauthorized', onUnauthorized);
  }, []);

  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      setError('');
      const category = 'ALL';
      const [sumData, entriesData, settingsData] = await Promise.all([
        api.getSummary(period),
        api.getEntries({
          type: typeFilter,
          category,
          search,
          limit: 150
        }),
        api.getSettings()
      ]);
      setSummary(sumData);
      setEntries(entriesData.entries);
      setSettings(settingsData);
    } catch (err) {
      setError(err.message || 'Unable to connect to treasury server.');
    } finally {
      setLoading(false);
    }
  }, [user, period, typeFilter, search]);

  useEffect(() => {
    if (user) {
      loadData();
    }
  }, [user, loadData]);

  const handleLogout = () => {
    clearAuthToken();
    setUser(null);
    setSummary(null);
    setEntries([]);
  };

  const handleCreateEntry = async (payload) => {
    await api.createEntry({ ...payload, period });
    await loadData();
  };

  const handleDeleteEntry = async (id) => {
    try {
      await api.deleteEntry(id, period);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveSettings = async (updates) => {
    const updated = await api.updateSettings(updates);
    setSettings(updated);
  };

  const cashflowEntries = entries.filter((e) =>
    ['CAPITAL_ADD', 'TRANSFER', 'EXPENSE', 'DRAW', 'OPENING_PROFIT'].includes(e.entry_type)
  );

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-xs font-medium text-slate-500">
        Loading Treasury...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginScreen
        needsSetup={needsSetup}
        onAuthenticated={(authedUser) => {
          setNeedsSetup(false);
          setUser(authedUser);
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#F8FAFF] text-slate-900">
      {/* GCash Partner White Header */}
      <header className="sticky top-0 z-20 border-b border-blue-100/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="Brand Logo"
              className="h-9 w-9 rounded-full object-cover ring-2 ring-blue-100"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-slate-950">
                  {settings?.business_name || 'GCash Operations & Treasury'}
                </h1>
                <span className="hidden rounded-full bg-[#EBF4FF] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#007DFE] sm:inline-block">
                  GCash Partner
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-400">
                Connected Wallet & Cash Drawer Ledger
              </p>
            </div>
          </div>

          {/* Pill Navigation Tabs */}
          <nav className="flex items-center gap-1 overflow-x-auto rounded-full border border-blue-100 bg-[#F5F9FF] p-1">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    active
                      ? 'bg-[#007DFE] text-white'
                      : 'text-slate-600 hover:bg-white hover:text-[#007DFE]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Period Filter, Refresh & Sign Out */}
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-full border border-blue-100 bg-[#F5F9FF] p-0.5">
              {PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPeriod(p.id)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                    period === p.id
                      ? 'bg-[#007DFE] text-white'
                      : 'text-slate-500 hover:text-[#007DFE]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={loadData}
              title="Refresh ledger"
              className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title={`Sign out (${user.full_name || user.username})`}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        {error && (
          <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {activeTab !== 'settings' && (
          <BalanceHeader summary={summary} settings={settings} />
        )}

        {activeTab === 'overview' && (
          <div className="space-y-5">
            {/* Period Volume Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Cash-In Volume
                </span>
                <p className="font-mono-num mt-1 text-lg font-semibold text-slate-900">
                  {formatPHP(summary?.cash_in_volume ?? 0)}
                </p>
                <span className="text-[11px] text-slate-500">
                  {summary?.cash_in_count ?? 0} txns
                </span>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Cash-Out Volume
                </span>
                <p className="font-mono-num mt-1 text-lg font-semibold text-slate-900">
                  {formatPHP(summary?.cash_out_volume ?? 0)}
                </p>
                <span className="text-[11px] text-slate-500">
                  {summary?.cash_out_count ?? 0} txns
                </span>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Fees Collected
                </span>
                <p className="font-mono-num mt-1 text-lg font-semibold text-emerald-700">
                  {formatPHP(summary?.total_fees ?? 0)}
                </p>
                <span className="text-[11px] text-slate-500">Gross revenue</span>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Expenses & Draws
                </span>
                <p className="font-mono-num mt-1 text-lg font-semibold text-rose-600">
                  {formatPHP((summary?.total_expenses ?? 0) + (summary?.total_draws ?? 0))}
                </p>
                <span className="text-[11px] text-slate-500">Operational outflow</span>
              </div>
            </div>

            <LedgerTable
              title="Recent Ledger Activity"
              entries={entries}
              typeFilter={typeFilter}
              onTypeFilterChange={setTypeFilter}
              search={search}
              onSearchChange={setSearch}
              onDelete={handleDeleteEntry}
            />
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="space-y-5">
            <TransactionForm
              summary={summary}
              settings={settings}
              onSubmit={handleCreateEntry}
            />
            <LedgerTable
              title="Transaction History"
              entries={entries}
              typeFilter={typeFilter}
              onTypeFilterChange={setTypeFilter}
              search={search}
              onSearchChange={setSearch}
              onDelete={handleDeleteEntry}
            />
          </div>
        )}

        {activeTab === 'cashflow' && (
          <div className="space-y-5">
            <CashflowTab summary={summary} onSubmit={handleCreateEntry} />
            <LedgerTable
              title="Capital, Rebalance & Operational Cashflow Log"
              entries={cashflowEntries}
              typeFilter={typeFilter}
              onTypeFilterChange={setTypeFilter}
              search={search}
              onSearchChange={setSearch}
              onDelete={handleDeleteEntry}
              showFilters={false}
            />
          </div>
        )}

        {activeTab === 'settings' && (
          <SettingsTab settings={settings} onSave={handleSaveSettings} />
        )}
      </main>
    </div>
  );
}
