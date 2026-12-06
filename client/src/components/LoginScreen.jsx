import { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  TrendingUp,
  User,
  Wallet
} from 'lucide-react';
import { api, setAuthToken } from '../lib/api';

const CAROUSEL_SLIDES = [
  {
    badge: 'Connected Treasury',
    title: 'Real-Time GCash & Cash Sync',
    description:
      'Every Cash-In and Cash-Out automatically reconciles your GCash Wallet and physical Cash on Hand with zero manual math.',
    metricLabel: 'Dual-Wallet Accuracy',
    metricValue: '100% Synced',
    icon: Wallet
  },
  {
    badge: '2% Fee Matrix',
    title: 'Automated Service Fee Guide',
    description:
      'Built-in tiered fee calculation with live Projected Balance Impact preview before you post any customer transaction.',
    metricLabel: 'Standard Rate',
    metricValue: '2.0% Tiered',
    icon: ArrowLeftRight
  },
  {
    badge: 'Audit & Cashflow',
    title: 'Capital, Rebalance & Net Profit',
    description:
      'Track capital top-ups, 7-Eleven/bank transfers, operational expenses, and net operating profit in one corporate ledger.',
    metricLabel: 'Cloud Persistence',
    metricValue: 'Real-Time Cloud',
    icon: TrendingUp
  }
];

function GCashPartnerMark({ light = false }) {
  return (
    <div className="inline-flex items-center gap-2">
      {/* Crisp vector GCash-style G emblem */}
      <svg
        viewBox="0 0 36 36"
        className="h-7 w-7 shrink-0"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="18" cy="18" r="18" fill={light ? '#FFFFFF' : '#007DFE'} />
        <path
          d="M17.5 11C13.6 11 10.5 14.1 10.5 18C10.5 21.9 13.6 25 17.5 25C20.9 25 23.6 22.6 24.3 19.4H18V16.9H27.2C27.3 17.3 27.3 17.7 27.3 18.2C27.3 23.6 23.1 27.5 17.5 27.5C12.2 27.5 8 23.3 8 18C8 12.7 12.2 8.5 17.5 8.5C20.2 8.5 22.6 9.5 24.3 11.2L22.4 13.1C21.1 11.8 19.4 11 17.5 11Z"
          fill={light ? '#007DFE' : '#FFFFFF'}
        />
      </svg>
      <div className="leading-none">
        <span
          className={`text-sm font-bold tracking-tight ${
            light ? 'text-white' : 'text-[#007DFE]'
          }`}
        >
          GCash
        </span>
        <span
          className={`ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
            light
              ? 'bg-white/20 text-white'
              : 'border border-blue-200 bg-blue-50 text-[#007DFE]'
          }`}
        >
          Partner
        </span>
      </div>
    </div>
  );
}

export default function LoginScreen({ needsSetup, onAuthenticated }) {
  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showUsername, setShowUsername] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [slideIdx, setSlideIdx] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % CAROUSEL_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (needsSetup) {
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      const res = needsSetup
        ? await api.setupAdmin({ username, full_name: fullName, password })
        : await api.login({ username, password });
      setAuthToken(res.token);
      onAuthenticated(res.user);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const slide = CAROUSEL_SLIDES[slideIdx];
  const SlideIcon = slide.icon;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFF] px-4 py-8">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-xl border border-slate-200 bg-white lg:grid-cols-12">
        {/* Left Panel: White-Dominant GCash Partner Branding + Carousel */}
        <div className="relative flex flex-col justify-between border-b border-slate-200 bg-[#F4F8FF] p-8 text-slate-900 lg:col-span-6 lg:border-b-0 lg:border-r">
          {/* Top Partner Lockup */}
          <div className="flex items-center justify-between">
            <GCashPartnerMark />
            <div className="flex items-center gap-2 rounded-full border border-blue-200 bg-white px-2.5 py-1">
              <img
                src="/logo.png"
                alt="Partner Trademark"
                className="h-5 w-5 rounded-full object-cover ring-1 ring-slate-200"
              />
              <span className="text-[11px] font-semibold text-slate-700">
                Authorized Desk
              </span>
            </div>
          </div>

          {/* Carousel Content */}
          <div className="my-10 space-y-5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#007DFE]">
              <SlideIcon className="h-3.5 w-3.5" />
              {slide.badge}
            </div>

            <div className="min-h-[120px] space-y-2.5">
              <h2 className="text-2xl font-bold tracking-tight text-slate-950">
                {slide.title}
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                {slide.description}
              </p>
            </div>

            {/* Metric Highlight Card */}
            <div className="flex items-center justify-between rounded-lg border border-blue-100 bg-white px-4 py-3">
              <span className="text-xs font-medium text-slate-500">
                {slide.metricLabel}
              </span>
              <span className="font-mono-num text-sm font-semibold text-[#007DFE]">
                {slide.metricValue}
              </span>
            </div>
          </div>

          {/* Carousel Controls */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-1.5">
              {CAROUSEL_SLIDES.map((s, idx) => (
                <button
                  key={s.title}
                  type="button"
                  aria-label={`Slide ${idx + 1}`}
                  onClick={() => setSlideIdx(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === slideIdx ? 'w-6 bg-[#007DFE]' : 'w-2 bg-blue-200 hover:bg-blue-300'
                  }`}
                />
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Previous slide"
                onClick={() =>
                  setSlideIdx((prev) => (prev - 1 + CAROUSEL_SLIDES.length) % CAROUSEL_SLIDES.length)
                }
                className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 transition-colors hover:border-blue-200 hover:text-[#007DFE]"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Next slide"
                onClick={() => setSlideIdx((prev) => (prev + 1) % CAROUSEL_SLIDES.length)}
                className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 transition-colors hover:border-blue-200 hover:text-[#007DFE]"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Panel: Sign In / Initial Setup */}
        <div className="flex flex-col justify-center p-8 lg:col-span-6">
          <div className="mb-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="Brand Logo"
                className="h-10 w-10 rounded-full object-cover ring-1 ring-slate-200"
              />
              <div>
                <h1 className="text-base font-semibold tracking-tight text-slate-950">
                  {needsSetup ? 'Partner Desk Setup' : 'Partner Portal Sign In'}
                </h1>
                <p className="text-xs text-slate-500">
                  {needsSetup
                    ? 'Create your administrator credentials'
                    : 'Access your connected GCash & Cash ledger'}
                </p>
              </div>
            </div>
          </div>

          {needsSetup && (
            <div className="mb-4 flex items-start gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-blue-800">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#007DFE]" />
              <span>
                No accounts found in database. Create the first admin account to secure your ledger.
              </span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {needsSetup && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Jay Ryan Lim"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#007DFE] focus:outline-none"
                />
              </div>
            )}

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700">Username</label>
                <span className="text-[10px] font-medium text-slate-400">
                  {showUsername ? 'Visible' : 'Masked'}
                </span>
              </div>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username"
                  className={`w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#007DFE] focus:outline-none ${
                    !showUsername && username ? 'mask-autofill' : ''
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowUsername((v) => !v)}
                  title={showUsername ? 'Hide username' : 'Show username'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showUsername ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#007DFE] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {needsSetup && (
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Confirm Password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#007DFE] focus:outline-none"
                />
              </div>
            )}

            {error && (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-md bg-[#007DFE] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0066E0] disabled:opacity-50"
            >
              {loading
                ? 'Please wait...'
                : needsSetup
                ? 'Create Admin Account & Sign In'
                : 'Sign In to Partner Desk'}
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-[11px] text-slate-400">
            <GCashPartnerMark />
            <span>Encrypted Session</span>
          </div>
        </div>
      </div>
    </div>
  );
}
