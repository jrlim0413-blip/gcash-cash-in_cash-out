import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '.env') });

const supabaseUrl = process.env.SUPABASE_URL?.trim();
const supabaseKey = (
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
)?.trim();

const supabase =
  supabaseUrl && supabaseKey
    ? createClient(supabaseUrl, supabaseKey, {
        auth: { persistSession: false, autoRefreshToken: false }
      })
    : null;

function ensureClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server/.env'
    );
  }
  return supabase;
}

const defaultSettings = {
  business_name: 'GCash Operations & Treasury',
  low_gcash_threshold: '2000',
  low_cash_threshold: '2000',
  fee_tiers: [
    { min: 1, max: 500, fee: 10 },
    { min: 501, max: 1000, fee: 20 },
    { min: 1001, max: 1500, fee: 30 },
    { min: 1501, max: 2000, fee: 40 },
    { min: 2001, max: 2500, fee: 50 },
    { min: 2501, max: 3000, fee: 60 },
    { min: 3001, max: 3500, fee: 70 },
    { min: 3501, max: 4000, fee: 80 },
    { min: 4001, max: 4500, fee: 90 },
    { min: 4501, max: 5000, fee: 100 },
    { min: 5001, max: 6000, fee: 120 },
    { min: 6001, max: 7000, fee: 140 },
    { min: 7001, max: 8000, fee: 160 },
    { min: 8001, max: 9000, fee: 180 },
    { min: 9001, max: 10000, fee: 200 }
  ]
};

export async function getCurrentBalances() {
  const client = ensureClient();
  const { data, error } = await client
    .from('ledger_entries')
    .select('gcash_delta, cash_delta');

  if (error) throw new Error(error.message);

  let gcash = 0;
  let cash = 0;
  for (const row of data || []) {
    gcash += Number(row.gcash_delta || 0);
    cash += Number(row.cash_delta || 0);
  }

  return {
    gcash_balance: Number(gcash.toFixed(2)),
    cash_balance: Number(cash.toFixed(2))
  };
}

export function computeDeltas(payload) {
  const {
    entry_type,
    amount,
    fee = 0,
    fee_channel = 'CASH',
    target_account = 'GCASH',
    direction = 'CASH_TO_GCASH',
    skip_balance_impact = false,
    include_fee_in_profit = false
  } = payload;

  const amt = Number(amount);
  const f = Number(fee || 0);

  if (!Number.isFinite(amt) || amt <= 0) {
    throw new Error('Amount must be greater than zero.');
  }
  if (!Number.isFinite(f) || f < 0) {
    throw new Error('Fee cannot be negative.');
  }

  if (skip_balance_impact && (entry_type === 'CASH_IN' || entry_type === 'CASH_OUT')) {
    return {
      gcash_delta: 0,
      cash_delta: 0,
      category: include_fee_in_profit ? 'TRANSACTION' : 'HISTORICAL'
    };
  }

  let gcash_delta = 0;
  let cash_delta = 0;
  let category = 'TRANSACTION';

  switch (entry_type) {
    case 'CASH_IN': {
      category = 'TRANSACTION';
      if (fee_channel === 'GCASH') {
        gcash_delta = -(amt - f);
        cash_delta = amt;
      } else {
        gcash_delta = -amt;
        cash_delta = amt + f;
      }
      break;
    }
    case 'CASH_OUT': {
      category = 'TRANSACTION';
      if (fee_channel === 'GCASH') {
        gcash_delta = amt + f;
        cash_delta = -amt;
      } else {
        gcash_delta = amt;
        cash_delta = -(amt - f);
      }
      break;
    }
    case 'CAPITAL_ADD': {
      category = 'CASHFLOW';
      if (target_account === 'GCASH') {
        gcash_delta = amt;
      } else if (target_account === 'CASH') {
        cash_delta = amt;
      } else {
        throw new Error('Invalid target account for capital addition.');
      }
      break;
    }
    case 'TRANSFER': {
      category = 'CASHFLOW';
      if (direction === 'CASH_TO_GCASH') {
        cash_delta = -(amt + f);
        gcash_delta = amt;
      } else if (direction === 'GCASH_TO_CASH') {
        gcash_delta = -(amt + f);
        cash_delta = amt;
      } else {
        throw new Error('Invalid transfer direction.');
      }
      break;
    }
    case 'EXPENSE':
    case 'DRAW': {
      category = 'OPERATIONAL';
      if (target_account === 'GCASH') {
        gcash_delta = -amt;
      } else if (target_account === 'CASH') {
        cash_delta = -amt;
      } else {
        throw new Error('Invalid account for expense/draw.');
      }
      break;
    }
    case 'OPENING_PROFIT': {
      category = 'CASHFLOW';
      gcash_delta = 0;
      cash_delta = 0;
      break;
    }
    default:
      throw new Error(`Unsupported entry type: ${entry_type}`);
  }

  return {
    gcash_delta: Number(gcash_delta.toFixed(2)),
    cash_delta: Number(cash_delta.toFixed(2)),
    category
  };
}

export async function createLedgerEntry(payload) {
  const client = ensureClient();
  const {
    entry_type,
    reference_no = '',
    customer_name = '',
    mobile_number = '',
    notes = '',
    amount,
    fee = 0,
    fee_channel = 'CASH',
    target_account = null,
    direction = 'CASH_TO_GCASH',
    created_at
  } = payload;

  const { gcash_delta, cash_delta, category } = computeDeltas(payload);
  const current = await getCurrentBalances();

  const nextGcash = Number((current.gcash_balance + gcash_delta).toFixed(2));
  const nextCash = Number((current.cash_balance + cash_delta).toFixed(2));

  if (nextGcash < 0) {
    throw new Error(
      `Insufficient GCash balance (Available: ₱${current.gcash_balance.toLocaleString('en-PH', {
        minimumFractionDigits: 2
      })}).`
    );
  }
  if (nextCash < 0) {
    throw new Error(
      `Insufficient Cash on Hand (Available: ₱${current.cash_balance.toLocaleString('en-PH', {
        minimumFractionDigits: 2
      })}).`
    );
  }

  const timestamp = created_at || new Date().toISOString();
  const resolvedAccount = entry_type === 'TRANSFER' ? direction : target_account;

  const { data, error } = await client
    .from('ledger_entries')
    .insert({
      created_at: timestamp,
      entry_type,
      category,
      reference_no: String(reference_no || '').trim(),
      customer_name: String(customer_name || '').trim(),
      mobile_number: String(mobile_number || '').trim(),
      notes: String(notes || '').trim(),
      amount: Number(amount),
      fee: Number(fee || 0),
      fee_channel: fee_channel || 'CASH',
      target_account: resolvedAccount,
      gcash_delta,
      cash_delta,
      gcash_balance_after: nextGcash,
      cash_balance_after: nextCash
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}

export async function deleteLedgerEntry(id) {
  const client = ensureClient();
  const entryId = Number(id);

  const { data: existing, error: findErr } = await client
    .from('ledger_entries')
    .select('*')
    .eq('id', entryId)
    .maybeSingle();

  if (findErr) throw new Error(findErr.message);
  if (!existing) throw new Error('Ledger entry not found.');

  // Fetch all entries except the one being deleted to validate running balances
  const { data: remaining, error: listErr } = await client
    .from('ledger_entries')
    .select('id, gcash_delta, cash_delta, gcash_balance_after, cash_balance_after')
    .neq('id', entryId)
    .order('created_at', { ascending: true })
    .order('id', { ascending: true });

  if (listErr) throw new Error(listErr.message);

  let gcash = 0;
  let cash = 0;
  const updates = [];

  for (const row of remaining || []) {
    gcash = Number((gcash + Number(row.gcash_delta || 0)).toFixed(2));
    cash = Number((cash + Number(row.cash_delta || 0)).toFixed(2));
    if (gcash < 0 || cash < 0) {
      throw new Error(
        'Cannot delete this entry because a subsequent transaction would result in a negative balance.'
      );
    }
    if (
      Number(row.gcash_balance_after) !== gcash ||
      Number(row.cash_balance_after) !== cash
    ) {
      updates.push({ id: row.id, gcash_balance_after: gcash, cash_balance_after: cash });
    }
  }

  const { error: delErr } = await client.from('ledger_entries').delete().eq('id', entryId);
  if (delErr) throw new Error(delErr.message);

  for (const upd of updates) {
    const { error: updErr } = await client
      .from('ledger_entries')
      .update({
        gcash_balance_after: upd.gcash_balance_after,
        cash_balance_after: upd.cash_balance_after
      })
      .eq('id', upd.id);
    if (updErr) throw new Error(updErr.message);
  }

  return { deletedId: entryId };
}

function getPeriodCutoff(period) {
  if (period === 'today') {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  }
  if (period === '7d') {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString();
  }
  if (period === '30d') {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString();
  }
  return null;
}

export async function getSummary(period = 'today') {
  const client = ensureClient();
  const { data: rows, error } = await client
    .from('ledger_entries')
    .select('created_at, entry_type, amount, fee, gcash_delta, cash_delta');

  if (error) throw new Error(error.message);

  const cutoff = getPeriodCutoff(period);

  let gcash_balance = 0;
  let cash_balance = 0;

  let cash_in_volume = 0;
  let cash_out_volume = 0;
  let total_fees = 0;
  let capital_added = 0;
  let total_expenses = 0;
  let total_draws = 0;
  let cash_in_count = 0;
  let cash_out_count = 0;

  let all_time_fees = 0;
  let all_time_capital = 0;
  let all_time_expenses = 0;
  let all_time_transfer_fees = 0;

  for (const row of rows || []) {
    const amt = Number(row.amount || 0);
    const fee = Number(row.fee || 0);
    gcash_balance += Number(row.gcash_delta || 0);
    cash_balance += Number(row.cash_delta || 0);

    if (row.entry_type === 'CASH_IN' || row.entry_type === 'CASH_OUT') {
      if (row.category !== 'HISTORICAL') {
        all_time_fees += fee;
      }
    } else if (row.entry_type === 'OPENING_PROFIT') {
      all_time_fees += amt;
    } else if (row.entry_type === 'CAPITAL_ADD') {
      all_time_capital += amt;
    } else if (row.entry_type === 'EXPENSE') {
      all_time_expenses += amt;
    } else if (row.entry_type === 'TRANSFER') {
      all_time_transfer_fees += fee;
    }

    const inPeriod = !cutoff || new Date(row.created_at).toISOString() >= cutoff;
    if (!inPeriod) continue;

    if (row.entry_type === 'CASH_IN') {
      if (row.category !== 'HISTORICAL') {
        cash_in_volume += amt;
        total_fees += fee;
        cash_in_count += 1;
      }
    } else if (row.entry_type === 'CASH_OUT') {
      if (row.category !== 'HISTORICAL') {
        cash_out_volume += amt;
        total_fees += fee;
        cash_out_count += 1;
      }
    } else if (row.entry_type === 'CAPITAL_ADD') {
      capital_added += amt;
    } else if (row.entry_type === 'EXPENSE') {
      total_expenses += amt;
    } else if (row.entry_type === 'DRAW') {
      total_draws += amt;
    } else if (row.entry_type === 'OPENING_PROFIT') {
      total_fees += amt;
    }
  }

  gcash_balance = Number(gcash_balance.toFixed(2));
  cash_balance = Number(cash_balance.toFixed(2));
  const total_float = Number((gcash_balance + cash_balance).toFixed(2));

  return {
    gcash_balance,
    cash_balance,
    total_float,
    period,
    cash_in_volume: Number(cash_in_volume.toFixed(2)),
    cash_out_volume: Number(cash_out_volume.toFixed(2)),
    total_fees: Number(total_fees.toFixed(2)),
    capital_added: Number(capital_added.toFixed(2)),
    total_expenses: Number(total_expenses.toFixed(2)),
    total_draws: Number(total_draws.toFixed(2)),
    cash_in_count,
    cash_out_count,
    net_profit_period: Number((total_fees - total_expenses).toFixed(2)),
    net_profit_all_time: Number(
      (all_time_fees - all_time_expenses - all_time_transfer_fees).toFixed(2)
    ),
    all_time_capital: Number(all_time_capital.toFixed(2))
  };
}

export async function getLedgerEntries({ type, category, search, limit = 100, offset = 0 } = {}) {
  const client = ensureClient();
  const lim = Number(limit);
  const off = Number(offset);

  let query = client
    .from('ledger_entries')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(off, off + lim - 1);

  if (type && type !== 'ALL') {
    query = query.eq('entry_type', type);
  }
  if (category && category !== 'ALL') {
    query = query.eq('category', category);
  }
  if (search && search.trim()) {
    const q = `%${search.trim()}%`;
    query = query.or(
      `reference_no.ilike.${q},customer_name.ilike.${q},mobile_number.ilike.${q},notes.ilike.${q}`
    );
  }

  const { data, count, error } = await query;
  if (error) throw new Error(error.message);

  return {
    entries: data || [],
    total: count ?? (data ? data.length : 0)
  };
}

export async function getSettings() {
  const client = ensureClient();
  const { data, error } = await client.from('settings').select('key, value');
  if (error) throw new Error(error.message);

  const obj = { ...defaultSettings };
  for (const r of data || []) {
    obj[r.key] = r.key === 'fee_tiers' ? JSON.parse(r.value) : r.value;
  }
  return obj;
}

export async function updateSettings(updates) {
  const client = ensureClient();
  const rows = Object.entries(updates).map(([key, val]) => ({
    key,
    value: typeof val === 'string' ? val : JSON.stringify(val)
  }));

  const { error } = await client.from('settings').upsert(rows, { onConflict: 'key' });
  if (error) throw new Error(error.message);

  return getSettings();
}

export async function getUserCount() {
  const client = ensureClient();
  const { count, error } = await client
    .from('app_users')
    .select('id', { count: 'exact', head: true });
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function findUserByUsername(username) {
  const client = ensureClient();
  const { data, error } = await client
    .from('app_users')
    .select('*')
    .eq('username', String(username || '').trim().toLowerCase())
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function createUser({ username, full_name, password_hash, role = 'ADMIN' }) {
  const client = ensureClient();
  const cleanUser = String(username || '').trim().toLowerCase();
  if (!cleanUser || cleanUser.length < 3) {
    throw new Error('Username must be at least 3 characters.');
  }
  const { data, error } = await client
    .from('app_users')
    .insert({
      username: cleanUser,
      full_name: String(full_name || 'Administrator').trim(),
      password_hash,
      role
    })
    .select('id, username, full_name, role, created_at')
    .single();
  if (error) throw new Error(error.message);
  return data;
}
