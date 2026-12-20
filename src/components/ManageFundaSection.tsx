import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import {
  FundaCategory,
  FundaDirection,
  FundaEntry,
  FundaPaymentMethod,
  FundaStatus,
  Venue,
} from '../types';
import { formatCurrency } from '../lib/dateUtils';
import {
  deleteFundEntry,
  FundaEntryInput,
  saveFundEntry,
  updateFundEntryStatus,
} from '../lib/firestoreService';

const FUNDA_CATEGORY_LABEL: Record<FundaCategory, string> = {
  registration_fee: 'Registration Fee',
  commission: 'Booking Commission',
  subscription: 'Featured / Subscription',
  payout: 'Owner Payout',
  expense: 'Platform Expense',
  other: 'Other',
};

const PAYMENT_METHOD_LABEL: Record<FundaPaymentMethod, string> = {
  bank_transfer: 'Bank Transfer',
  cash: 'Cash',
  jazzcash: 'JazzCash',
  easypaisa: 'EasyPaisa',
  card: 'Card',
  other: 'Other',
};

const STATUS_STYLE: Record<FundaStatus, string> = {
  paid: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  refunded: 'bg-slate-100 text-slate-600 border-slate-200',
};

function makeEmptyEntry(): FundaEntryInput {
  return {
    title: '',
    category: 'registration_fee',
    direction: 'inflow',
    amount: 0,
    status: 'paid',
    venueName: '',
    ownerName: '',
    paymentMethod: 'bank_transfer',
    entryDate: new Date().toISOString().slice(0, 10),
    note: '',
  };
}

interface ManageFundaSectionProps {
  entries: FundaEntry[];
  venues: Venue[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onToast: (kind: 'ok' | 'err', text: string) => void;
}

export function ManageFundaSection({
  entries,
  venues,
  loading,
  onRefresh,
  onToast,
}: ManageFundaSectionProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FundaEntryInput>(makeEmptyEntry);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FundaStatus>('all');
  const [directionFilter, setDirectionFilter] = useState<'all' | FundaDirection>('all');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const metrics = useMemo(() => {
    let collected = 0;
    let pending = 0;
    let outflow = 0;
    for (const item of entries) {
      if (item.status === 'refunded') continue;
      if (item.direction === 'inflow') {
        if (item.status === 'paid') collected += item.amount;
        else if (item.status === 'pending') pending += item.amount;
      } else {
        if (item.status === 'paid') outflow += item.amount;
        else if (item.status === 'pending') pending += item.amount;
      }
    }
    return {
      collected,
      pending,
      outflow,
      netBalance: collected - outflow,
    };
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (directionFilter !== 'all' && item.direction !== directionFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.venueName.toLowerCase().includes(q) ||
        item.ownerName.toLowerCase().includes(q) ||
        FUNDA_CATEGORY_LABEL[item.category].toLowerCase().includes(q)
      );
    });
  }, [entries, search, statusFilter, directionFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(makeEmptyEntry());
    setFormOpen(true);
  };

  const openEdit = (entry: FundaEntry) => {
    setEditingId(entry.id);
    setForm({
      title: entry.title,
      category: entry.category,
      direction: entry.direction,
      amount: entry.amount,
      status: entry.status,
      venueName: entry.venueName,
      ownerName: entry.ownerName,
      paymentMethod: entry.paymentMethod,
      entryDate: entry.entryDate,
      note: entry.note,
    });
    setFormOpen(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.title.trim().length < 2) {
      onToast('err', 'Please enter a title (at least 2 characters).');
      return;
    }
    if (Number(form.amount) < 0 || Number.isNaN(Number(form.amount))) {
      onToast('err', 'Please enter a valid non-negative amount.');
      return;
    }
    setBusyKey('save');
    try {
      await saveFundEntry(form, editingId || undefined);
      await onRefresh();
      setFormOpen(false);
      setEditingId(null);
      onToast('ok', editingId ? 'Funda entry updated.' : 'New fund entry recorded.');
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Could not save funda entry.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleMarkPaid = async (entry: FundaEntry) => {
    setBusyKey(`paid_${entry.id}`);
    try {
      await updateFundEntryStatus(entry.id, 'paid');
      await onRefresh();
      onToast('ok', `Marked "${entry.title}" as paid.`);
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Could not update status.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDelete = async (entry: FundaEntry) => {
    setBusyKey(`del_${entry.id}`);
    try {
      await deleteFundEntry(entry.id);
      await onRefresh();
      onToast('ok', `Deleted "${entry.title}".`);
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Could not delete entry.');
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14243A]">
            Manage Funda
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track owner registration fees, booking commissions, featured subscriptions, payouts, and
            platform expenses.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="min-h-[40px] px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-sm font-bold hover:bg-[#C4A05D] inline-flex items-center gap-1.5 shadow-xs"
        >
          <Plus className="w-4 h-4" />
          Add Fund Entry
        </button>
      </div>

      {/* Hairline KPI Strip */}
      <div className="grid grid-cols-4 bg-white border border-[#E7DFD1] rounded-2xl divide-x divide-[#F0EAE0]">
        <div className="p-5">
          <p className="text-xs text-slate-500">Total Collected</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {formatCurrency(metrics.collected)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Paid inflows</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Pending Funds</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#8C6A2B]">
            {formatCurrency(metrics.pending)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Awaiting settlement</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Payouts & Expenses</p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-rose-700">
            {formatCurrency(metrics.outflow)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Paid outflows</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-500">Net Balance</p>
          <p
            className={`mt-1 text-2xl font-bold font-mono tabular-nums ${
              metrics.netBalance >= 0 ? 'text-[#14243A]' : 'text-rose-700'
            }`}
          >
            {formatCurrency(metrics.netBalance)}
          </p>
          <p className="mt-1 text-xs text-slate-500">{entries.length} total records</p>
        </div>
      </div>

      {/* Add / Edit Entry Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-[#D5B477]/60 rounded-2xl p-6 space-y-4 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-[#F0EAE0] pb-3">
            <h2 className="font-display text-xl font-semibold text-[#14243A]">
              {editingId ? 'Edit Fund Entry' : 'Record New Fund Entry'}
            </h2>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
              }}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="space-y-1 md:col-span-2">
              <span className="text-xs font-semibold text-slate-700">Title / Description *</span>
              <input
                type="text"
                required
                maxLength={120}
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g. Royal Marquee registration fee"
                className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Date *</span>
              <input
                type="date"
                required
                value={form.entryDate}
                onChange={(e) => setForm((p) => ({ ...p, entryDate: e.target.value }))}
                className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Category</span>
              <select
                value={form.category}
                onChange={(e) => {
                  const category = e.target.value as FundaCategory;
                  const direction: FundaDirection =
                    category === 'payout' || category === 'expense' ? 'outflow' : 'inflow';
                  setForm((p) => ({ ...p, category, direction }));
                }}
                className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
              >
                {(Object.keys(FUNDA_CATEGORY_LABEL) as FundaCategory[]).map((cat) => (
                  <option key={cat} value={cat}>
                    {FUNDA_CATEGORY_LABEL[cat]}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Type</span>
              <select
                value={form.direction}
                onChange={(e) =>
                  setForm((p) => ({ ...p, direction: e.target.value as FundaDirection }))
                }
                className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
              >
                <option value="inflow">Inflow (Received / Receivable)</option>
                <option value="outflow">Outflow (Payout / Expense)</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Amount (PKR) *</span>
              <input
                type="number"
                min={0}
                max={100000000}
                step="any"
                required
                value={form.amount}
                onChange={(e) =>
                  setForm((p) => ({ ...p, amount: Number(e.target.value) || 0 }))
                }
                className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
              />
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Status</span>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({ ...p, status: e.target.value as FundaStatus }))
                }
                className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
              >
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="refunded">Refunded</option>
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Payment Method</span>
              <select
                value={form.paymentMethod}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    paymentMethod: e.target.value as FundaPaymentMethod,
                  }))
                }
                className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
              >
                {(Object.keys(PAYMENT_METHOD_LABEL) as FundaPaymentMethod[]).map((m) => (
                  <option key={m} value={m}>
                    {PAYMENT_METHOD_LABEL[m]}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Banquet / Venue Name</span>
              <input
                type="text"
                list="funda-venues-datalist"
                maxLength={120}
                value={form.venueName}
                onChange={(e) => {
                  const nextName = e.target.value;
                  const match = venues.find((v) => v.name === nextName);
                  setForm((p) => ({
                    ...p,
                    venueName: nextName,
                    ownerName: match && !p.ownerName ? match.ownerName : p.ownerName,
                  }));
                }}
                placeholder="Optional venue reference"
                className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
              />
              <datalist id="funda-venues-datalist">
                {venues.map((v) => (
                  <option key={v.id} value={v.name} />
                ))}
              </datalist>
            </label>

            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">Owner / Party Name</span>
              <input
                type="text"
                maxLength={100}
                value={form.ownerName}
                onChange={(e) => setForm((p) => ({ ...p, ownerName: e.target.value }))}
                placeholder="Optional owner name"
                className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
              />
            </label>

            <label className="space-y-1 md:col-span-2">
              <span className="text-xs font-semibold text-slate-700">Reference Note</span>
              <input
                type="text"
                maxLength={500}
                value={form.note}
                onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
                placeholder="Receipt #, bank reference, or remarks"
                className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
              }}
              className="min-h-[40px] px-4 rounded-xl border border-[#DFD6C5] bg-white text-sm text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyKey === 'save'}
              className="min-h-[40px] px-5 rounded-xl bg-[#14243A] text-[#D5B477] text-sm font-bold hover:bg-[#1E3454] disabled:opacity-50"
            >
              {busyKey === 'save' ? 'Saving...' : editingId ? 'Save Changes' : 'Save Fund Entry'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, banquet, owner, or category..."
            className="w-full h-10 pl-10 pr-3 rounded-xl border border-[#DFD6C5] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#D5B477]"
          />
        </div>
        <select
          value={directionFilter}
          onChange={(e) => setDirectionFilter(e.target.value as 'all' | FundaDirection)}
          className="h-10 px-3 rounded-xl border border-[#DFD6C5] bg-white text-sm"
        >
          <option value="all">All Types</option>
          <option value="inflow">Inflows Only</option>
          <option value="outflow">Outflows Only</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | FundaStatus)}
          className="h-10 px-3 rounded-xl border border-[#DFD6C5] bg-white text-sm"
        >
          <option value="all">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {/* Ledger Table */}
      <section className="bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-slate-500 text-center">Loading funda ledger...</div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-10 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-[#F6EFE1] text-[#8C6A2B] flex items-center justify-center mx-auto">
              <Wallet className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-[#14243A]">No fund entries found</p>
            <p className="text-xs text-slate-500">
              Click &ldquo;Add Fund Entry&rdquo; to record owner registration fees, booking
              commissions, or platform expenses.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-[#FAF7F1] border-b border-[#E7DFD1] text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Entry</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAE0]">
                {filteredEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#FAF7F1]/70">
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {entry.entryDate}
                    </td>
                    <td className="py-3 px-4 min-w-[200px]">
                      <p className="font-semibold text-[#14243A]">{entry.title}</p>
                      {(entry.venueName || entry.ownerName) && (
                        <p className="text-xs text-slate-500">
                          {[entry.venueName, entry.ownerName].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {entry.note && (
                        <p className="text-[11px] text-slate-400 truncate max-w-xs">{entry.note}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {FUNDA_CATEGORY_LABEL[entry.category]}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                      {PAYMENT_METHOD_LABEL[entry.paymentMethod]}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 ${
                          entry.direction === 'inflow' ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {entry.direction === 'inflow' ? (
                          <ArrowDownLeft className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        )}
                        {entry.direction === 'inflow' ? '+' : '-'}
                        {formatCurrency(entry.amount)}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-semibold px-2 py-0.5 rounded-md border capitalize ${STATUS_STYLE[entry.status]}`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        {entry.status === 'pending' && (
                          <button
                            type="button"
                            disabled={busyKey === `paid_${entry.id}`}
                            onClick={() => void handleMarkPaid(entry)}
                            className="h-8 px-2.5 rounded-lg bg-[#14243A] text-[#D5B477] text-[11px] font-semibold hover:bg-[#1E3454] inline-flex items-center gap-1 disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            Mark Paid
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(entry)}
                          className="h-8 px-2.5 rounded-lg border border-[#DFD6C5] bg-white text-xs text-[#14243A] hover:bg-[#F8F5EF]"
                          aria-label={`Edit ${entry.title}`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyKey === `del_${entry.id}`}
                          onClick={() => void handleDelete(entry)}
                          className="h-8 px-2.5 rounded-lg border border-rose-200 bg-rose-50 text-xs text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                          aria-label={`Delete ${entry.title}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
