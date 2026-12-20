import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Headphones,
  Inbox,
  MapPin,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Star,
  Tag,
} from 'lucide-react';
import {
  ActivityLogEntry,
  BookingInquiry,
  FundaEntry,
  FundaStatus,
  PromoBanner,
  SupportMessage,
  SupportStatus,
  UserProfile,
  Venue,
  VenueReview,
} from '../types';
import { CATEGORY_LABEL, VENUE_CATEGORIES } from '../data/showcase';
import { formatCurrency, formatShortDate } from '../lib/dateUtils';
import {
  fetchVenueReviews,
  updateFundEntryStatus,
  updateSupportMessageAdmin,
} from '../lib/firestoreService';
import { VenueImage } from './VenueImage';
import { SUPPORT_CATEGORY_LABELS } from './SupportModal';
import { AdminSection } from './AdminPanel';

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  bank_transfer: 'Bank Transfer',
  cash: 'Cash',
  jazzcash: 'JazzCash',
  easypaisa: 'EasyPaisa',
  card: 'Card',
  other: 'Other',
};

const FUNDA_CATEGORY_LABEL: Record<string, string> = {
  registration_fee: 'Registration Fee',
  commission: 'Booking Commission',
  subscription: 'Subscription',
  payout: 'Owner Payout',
  expense: 'Operating Expense',
  other: 'Other',
};

function formatDateTime(ms: number): string {
  if (!ms) return '—';
  try {
    return new Date(ms).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

/* -------------------------------------------------------------------------- */
/* 1. PAYMENTS & TRANSACTIONS                                                  */
/* -------------------------------------------------------------------------- */
export function PaymentsSection({
  entries,
  loading,
  onRefresh,
  onOpenFunda,
  onToast,
}: {
  entries: FundaEntry[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onOpenFunda: () => void;
  onToast: (kind: 'ok' | 'err', text: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | FundaStatus>('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [busyId, setBusyId] = useState<string | null>(null);

  const stats = useMemo(() => {
    let paidIn = 0;
    let pendingAmt = 0;
    let refundedAmt = 0;
    for (const e of entries) {
      if (e.status === 'paid' && e.direction === 'inflow') paidIn += e.amount;
      if (e.status === 'pending') pendingAmt += e.amount;
      if (e.status === 'refunded') refundedAmt += e.amount;
    }
    return { count: entries.length, paidIn, pendingAmt, refundedAmt };
  }, [entries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...entries]
      .sort((a, b) => (b.entryDate || '').localeCompare(a.entryDate || ''))
      .filter((e) => {
        if (statusFilter !== 'all' && e.status !== statusFilter) return false;
        if (methodFilter !== 'all' && e.paymentMethod !== methodFilter) return false;
        if (!q) return true;
        return (
          e.title.toLowerCase().includes(q) ||
          e.venueName.toLowerCase().includes(q) ||
          e.ownerName.toLowerCase().includes(q) ||
          e.note.toLowerCase().includes(q)
        );
      });
  }, [entries, search, statusFilter, methodFilter]);

  const markPaid = async (entry: FundaEntry) => {
    setBusyId(entry.id);
    try {
      await updateFundEntryStatus(entry.id, 'paid');
      await onRefresh();
      onToast('ok', `Marked "${entry.title}" as paid.`);
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Could not update status.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14243A]">
            Payments &amp; Transactions
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Track every incoming payment, owner payout, and pending transaction across the platform.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenFunda}
          className="h-10 px-4 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-semibold hover:bg-[#1E3454]"
        >
          Add Entry in Manage Funds
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs leading-tight text-slate-500">Total Transactions</p>
          <p className="mt-0.5 text-2xl font-bold font-mono tabular-nums text-[#14243A]">
            {stats.count}
          </p>
        </div>
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs leading-tight text-slate-500">Paid Inflows</p>
          <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-emerald-700 truncate">
            {formatCurrency(stats.paidIn)}
          </p>
        </div>
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs leading-tight text-slate-500">Pending Amount</p>
          <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-amber-700 truncate">
            {formatCurrency(stats.pendingAmt)}
          </p>
        </div>
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs leading-tight text-slate-500">Refunded Total</p>
          <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-rose-700 truncate">
            {formatCurrency(stats.refundedAmt)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search transaction, banquet, or owner..."
            className="w-full h-10 pl-10 pr-3.5 rounded-xl border border-[#DFD6C5] bg-white text-sm"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | FundaStatus)}
          className="h-10 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs font-medium text-[#14243A]"
        >
          <option value="all">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="refunded">Refunded</option>
        </select>
        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="h-10 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs font-medium text-[#14243A]"
        >
          <option value="all">All Methods</option>
          {Object.entries(PAYMENT_METHOD_LABEL).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden">
        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500">Loading transactions...</p>
        ) : filtered.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">
            No transactions match the current filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E7DFD1] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Title &amp; Category</th>
                  <th className="py-3 px-4">Banquet / Owner</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {item.entryDate || '—'}
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#14243A]">{item.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {FUNDA_CATEGORY_LABEL[item.category] || item.category}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-slate-900">{item.venueName || '—'}</p>
                      <p className="text-[11px] text-slate-500">{item.ownerName || '—'}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {PAYMENT_METHOD_LABEL[item.paymentMethod] || item.paymentMethod}
                    </td>
                    <td
                      className={`py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                        item.direction === 'inflow' ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {item.direction === 'inflow' ? '+' : '-'}
                      {formatCurrency(item.amount)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${
                          item.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : item.status === 'pending'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      {item.status === 'pending' ? (
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void markPaid(item)}
                          className="px-3 py-1 rounded-lg bg-[#D5B477] text-[#14243A] text-[11px] font-bold hover:bg-[#C4A05D] disabled:opacity-50"
                        >
                          Mark Paid
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">Settled</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. REFUNDS & CANCELLATIONS                                                  */
/* -------------------------------------------------------------------------- */
export function RefundsSection({
  inquiries,
  entries,
}: {
  inquiries: BookingInquiry[];
  entries: FundaEntry[];
}) {
  const cancelledBookings = useMemo(
    () =>
      inquiries
        .filter((i) => i.status === 'cancelled' || i.status === 'declined')
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs),
    [inquiries],
  );
  const refundedEntries = useMemo(
    () => entries.filter((e) => e.status === 'refunded'),
    [entries],
  );
  const refundedTotal = useMemo(
    () => refundedEntries.reduce((sum, e) => sum + e.amount, 0),
    [refundedEntries],
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#14243A]">
          Refunds &amp; Cancellations
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Monitor refunded ledger entries alongside cancelled and declined booking requests.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs text-slate-500">Refunded Ledger Entries</p>
          <p className="mt-0.5 text-2xl font-bold font-mono tabular-nums text-rose-700">
            {refundedEntries.length}
          </p>
        </div>
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs text-slate-500">Total Refunded Amount</p>
          <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-rose-700">
            {formatCurrency(refundedTotal)}
          </p>
        </div>
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs text-slate-500">Cancelled / Declined Bookings</p>
          <p className="mt-0.5 text-2xl font-bold font-mono tabular-nums text-[#14243A]">
            {cancelledBookings.length}
          </p>
        </div>
      </div>

      <div className="bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#F0EAE0] flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-[#8C6A2B]" />
          <h2 className="font-display text-lg font-semibold text-[#14243A]">Refunded Entries</h2>
        </div>
        {refundedEntries.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No refunded transactions recorded yet.</p>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {refundedEntries.map((r) => (
              <div key={r.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold text-[#14243A]">{r.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {r.venueName || 'Platform'} · {r.entryDate} ·{' '}
                    {PAYMENT_METHOD_LABEL[r.paymentMethod] || r.paymentMethod}
                  </p>
                </div>
                <span className="font-mono font-bold text-rose-700">{formatCurrency(r.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#F0EAE0]">
          <h2 className="font-display text-lg font-semibold text-[#14243A]">
            Cancelled &amp; Declined Booking Requests
          </h2>
        </div>
        {cancelledBookings.length === 0 ? (
          <p className="p-6 text-sm text-slate-500">No cancelled or declined bookings yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E7DFD1] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Banquet</th>
                  <th className="py-3 px-4">Event Date</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cancelledBookings.map((inq) => (
                  <tr key={inq.id}>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900">{inq.customerName}</p>
                      <p className="text-[11px] text-slate-500">{inq.customerPhone}</p>
                    </td>
                    <td className="py-3 px-4 font-medium text-[#14243A]">{inq.venueName}</td>
                    <td className="py-3 px-4 text-slate-600">{formatShortDate(inq.eventDate)}</td>
                    <td className="py-3 px-4">
                      <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize bg-slate-100 text-slate-700 border border-slate-200">
                        {inq.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {inq.ownerNotes || inq.message || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. REVENUE & REPORTS                                                        */
/* -------------------------------------------------------------------------- */
export function RevenueReportsSection({
  entries,
  venues,
  inquiries,
}: {
  entries: FundaEntry[];
  venues: Venue[];
  inquiries: BookingInquiry[];
}) {
  const summary = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    let pending = 0;
    const byCategory: Record<string, { label: string; inflow: number; outflow: number }> = {};
    for (const e of entries) {
      const cat = e.category;
      if (!byCategory[cat]) {
        byCategory[cat] = { label: FUNDA_CATEGORY_LABEL[cat] || cat, inflow: 0, outflow: 0 };
      }
      if (e.status === 'paid') {
        if (e.direction === 'inflow') {
          inflow += e.amount;
          byCategory[cat].inflow += e.amount;
        } else {
          outflow += e.amount;
          byCategory[cat].outflow += e.amount;
        }
      } else if (e.status === 'pending') {
        pending += e.amount;
      }
    }
    const confirmedQuoted = inquiries
      .filter((i) => i.status === 'confirmed')
      .reduce((sum, i) => sum + (i.quotedAmount || 0), 0);
    return {
      inflow,
      outflow,
      net: inflow - outflow,
      pending,
      confirmedQuoted,
      chartRows: Object.values(byCategory),
    };
  }, [entries, inquiries]);

  const exportCsv = () => {
    const header = ['Date', 'Title', 'Category', 'Direction', 'Status', 'Amount', 'Venue', 'Owner', 'Method'];
    const rows = entries.map((e) => [
      e.entryDate,
      `"${e.title.replace(/"/g, '""')}"`,
      e.category,
      e.direction,
      e.status,
      String(e.amount),
      `"${(e.venueName || '').replace(/"/g, '""')}"`,
      `"${(e.ownerName || '').replace(/"/g, '""')}"`,
      e.paymentMethod,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ronaq-revenue-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14243A]">
            Revenue &amp; Reports
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Platform cashflow breakdown, confirmed booking quote volume, and CSV report export.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          disabled={entries.length === 0}
          className="h-10 px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold hover:bg-[#C4A05D] inline-flex items-center gap-1.5 disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          Export CSV Report
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs text-slate-500">Collected Revenue</p>
          <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-emerald-700 truncate">
            {formatCurrency(summary.inflow)}
          </p>
        </div>
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs text-slate-500">Expenses &amp; Payouts</p>
          <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-rose-700 truncate">
            {formatCurrency(summary.outflow)}
          </p>
        </div>
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs text-slate-500">Net Profit / Balance</p>
          <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-[#14243A] truncate">
            {formatCurrency(summary.net)}
          </p>
        </div>
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs text-slate-500">Confirmed Quote Volume</p>
          <p className="mt-0.5 text-xl font-bold font-mono tabular-nums text-[#8C6A2B] truncate">
            {formatCurrency(summary.confirmedQuoted)}
          </p>
          <p className="text-[11px] text-slate-500">{venues.length} total venues</p>
        </div>
      </div>

      <div className="bg-white border border-[#E7DFD1] rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#14243A]">
          Revenue vs. Outflow by Category
        </h2>
        {summary.chartRows.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-500">
            Add entries in Manage Funds to populate revenue charts.
          </p>
        ) : (
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summary.chartRows} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7DFD1" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: '#475569', fontSize: 12 }} tickLine={false} />
                <YAxis tick={{ fill: '#475569', fontSize: 11 }} tickLine={false} />
                <Tooltip formatter={(val) => formatCurrency(Number(val) || 0)} />
                <Bar dataKey="inflow" name="Inflow" fill="#14243A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="outflow" name="Outflow" fill="#D5B477" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. BANQUET CATEGORIES                                                       */
/* -------------------------------------------------------------------------- */
export function CategoriesSection({
  venues,
  onViewListings,
}: {
  venues: Venue[];
  onViewListings: () => void;
}) {
  const rows = useMemo(
    () =>
      VENUE_CATEGORIES.map((cat) => {
        const list = venues.filter((v) => v.category === cat.value);
        const approved = list.filter((v) => v.approvalStatus === 'approved').length;
        const pending = list.filter((v) => v.approvalStatus === 'pending').length;
        const featured = list.filter((v) => v.featured).length;
        const avgCap =
          list.length > 0
            ? Math.round(list.reduce((s, v) => s + v.maxCapacity, 0) / list.length)
            : 0;
        return { ...cat, total: list.length, approved, pending, featured, avgCap };
      }),
    [venues],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14243A]">
            Banquet Categories
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Overview of active venue categories across the mobile app and landing page filters.
          </p>
        </div>
        <button
          type="button"
          onClick={onViewListings}
          className="h-10 px-4 rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-xs font-semibold hover:bg-[#F8F5EF]"
        >
          View All Banquets
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {rows.map((cat) => (
          <div
            key={cat.value}
            className="bg-white border border-[#E7DFD1] rounded-2xl p-5 space-y-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-display text-lg font-semibold text-[#14243A]">{cat.label}</p>
                <p className="text-[11px] font-mono text-slate-400 mt-0.5">{cat.value}</p>
              </div>
              <span className="w-9 h-9 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1] flex items-center justify-center text-[#8C6A2B]">
                <Tag className="w-4 h-4" />
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#F0EAE0] text-center">
              <div>
                <p className="text-lg font-bold font-mono text-[#14243A]">{cat.total}</p>
                <p className="text-[10px] text-slate-500">Total</p>
              </div>
              <div>
                <p className="text-lg font-bold font-mono text-emerald-700">{cat.approved}</p>
                <p className="text-[10px] text-slate-500">Approved</p>
              </div>
              <div>
                <p className="text-lg font-bold font-mono text-amber-700">{cat.pending}</p>
                <p className="text-[10px] text-slate-500">Pending</p>
              </div>
            </div>
            <p className="text-[11px] text-slate-500">
              {cat.featured} featured · Avg max capacity:{' '}
              <span className="font-mono text-slate-800">{cat.avgCap || '—'}</span>
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. REVIEWS & RATINGS                                                        */
/* -------------------------------------------------------------------------- */
export function ReviewsSection({ venues }: { venues: Venue[] }) {
  const [selectedVenueId, setSelectedVenueId] = useState<string>(venues[0]?.id || '');
  const [reviews, setReviews] = useState<VenueReview[]>([]);
  const [loading, setLoading] = useState(false);

  const sortedVenues = useMemo(
    () => [...venues].sort((a, b) => b.ratingAvg - a.ratingAvg || b.reviewCount - a.reviewCount),
    [venues],
  );

  useEffect(() => {
    const targetId = selectedVenueId || sortedVenues[0]?.id || '';
    if (!targetId) {
      setReviews([]);
      return;
    }
    if (!selectedVenueId && targetId) setSelectedVenueId(targetId);
    let active = true;
    setLoading(true);
    fetchVenueReviews(targetId)
      .then((list) => {
        if (active) setReviews(list);
      })
      .catch(() => {
        if (active) setReviews([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedVenueId, sortedVenues]);

  const activeVenue = sortedVenues.find((v) => v.id === selectedVenueId) || null;
  const avgPlatformRating = useMemo(() => {
    const rated = venues.filter((v) => v.reviewCount > 0);
    if (rated.length === 0) return 0;
    return rated.reduce((s, v) => s + v.ratingAvg, 0) / rated.length;
  }, [venues]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#14243A]">
          Reviews &amp; Ratings
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Inspect customer ratings across every registered banquet and read submitted event reviews.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs text-slate-500">Average Platform Rating</p>
          <p className="mt-0.5 text-2xl font-bold font-mono text-[#8C6A2B]">
            {avgPlatformRating > 0 ? avgPlatformRating.toFixed(1) : '—'}
          </p>
        </div>
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs text-slate-500">Total Reviews Count</p>
          <p className="mt-0.5 text-2xl font-bold font-mono text-[#14243A]">
            {venues.reduce((s, v) => s + v.reviewCount, 0)}
          </p>
        </div>
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3">
          <p className="text-xs text-slate-500">Rated Venues</p>
          <p className="mt-0.5 text-2xl font-bold font-mono text-emerald-700">
            {venues.filter((v) => v.reviewCount > 0).length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-5">
        <div className="col-span-5 bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#F0EAE0] bg-[#FAF7F2]">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Select Banquet
            </p>
          </div>
          <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
            {sortedVenues.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No banquets registered yet.</p>
            ) : (
              sortedVenues.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSelectedVenueId(v.id)}
                  className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors ${
                    v.id === selectedVenueId ? 'bg-[#FAF7F2]' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#14243A] truncate">{v.name}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {CATEGORY_LABEL[v.category]} · {v.city}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono font-bold text-[#8C6A2B] inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-[#D5B477] text-[#D5B477]" />
                      {v.reviewCount > 0 ? v.ratingAvg.toFixed(1) : '—'}
                    </p>
                    <p className="text-[10px] text-slate-500">{v.reviewCount} reviews</p>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        <div className="col-span-7 bg-white border border-[#E7DFD1] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-[#14243A]">
              {activeVenue ? `Reviews for ${activeVenue.name}` : 'Customer Reviews'}
            </h2>
          </div>
          {loading ? (
            <p className="text-sm text-slate-500 py-8 text-center">Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              No customer reviews submitted for this banquet yet.
            </p>
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="p-4 rounded-xl border border-[#E7DFD1] bg-[#FAF7F2]/60 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-[#14243A]">{rev.authorName}</p>
                      <p className="text-[11px] text-slate-500">
                        {rev.eventType} · {formatDateTime(rev.createdAtMs)}
                      </p>
                    </div>
                    <span className="text-xs font-mono font-bold text-[#8C6A2B] inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 fill-[#D5B477] text-[#D5B477]" />
                      {rev.rating}/5
                    </span>
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. VERIFICATION MANAGEMENT                                                  */
/* -------------------------------------------------------------------------- */
export function VerificationSection({
  venues,
  onOpenRegistration,
}: {
  venues: Venue[];
  onOpenRegistration: () => void;
}) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14243A]">
            Verification Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Audit completeness of submitted Banquet &amp; Shade Hall details before publishing.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenRegistration}
          className="h-10 px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold hover:bg-[#C4A05D]"
        >
          Open Banquet Registration
        </button>
      </div>

      <div className="bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E7DFD1] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">Banquet</th>
                <th className="py-3 px-4">Contacts</th>
                <th className="py-3 px-4">Map Pin</th>
                <th className="py-3 px-4">Photos</th>
                <th className="py-3 px-4">Approval Status</th>
                <th className="py-3 px-4 text-right">Review</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {venues.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-500">
                    No venues submitted for verification yet.
                  </td>
                </tr>
              ) : (
                venues.map((v) => {
                  const hasContacts = Boolean(v.ownerName && v.managerName && v.banquetPhone);
                  const hasMap = Number.isFinite(v.mapLat) && Number.isFinite(v.mapLng) && (v.mapLat !== 0 || v.mapLng !== 0);
                  const hasPhotos = v.gallery.length >= 1;
                  return (
                    <tr key={v.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <VenueImage
                            src={v.gallery[0]}
                            alt={v.name}
                            className="w-12 h-9 rounded-lg object-cover border border-[#E7DFD1]"
                          />
                          <div>
                            <p className="font-semibold text-[#14243A]">{v.name}</p>
                            <p className="text-[11px] text-slate-500">
                              {v.area}, {v.city}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                            hasContacts ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {hasContacts ? 'Complete' : 'Missing fields'}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-700">
                          <MapPin className="w-3.5 h-3.5 text-[#8C6A2B]" />
                          {hasMap ? `${v.mapLat.toFixed(3)}, ${v.mapLng.toFixed(3)}` : 'Missing'}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-700">
                        {hasPhotos ? `${v.gallery.length} uploaded` : '0 photos'}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${
                            v.approvalStatus === 'approved'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : v.approvalStatus === 'pending'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {v.approvalStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={onOpenRegistration}
                          className="px-3 py-1.5 rounded-lg border border-[#DFD6C5] bg-white text-[#14243A] text-[11px] font-semibold hover:bg-[#F8F5EF]"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. NOTIFICATIONS CENTER                                                     */
/* -------------------------------------------------------------------------- */
export function NotificationsCenterSection({
  pendingVenues,
  pendingInquiries,
  supportMessages,
  onNavigate,
  onRefresh,
}: {
  pendingVenues: Venue[];
  pendingInquiries: BookingInquiry[];
  supportMessages: SupportMessage[];
  onNavigate: (section: AdminSection) => void;
  onRefresh: () => Promise<void>;
}) {
  const [filter, setFilter] = useState<'all' | 'registration' | 'booking' | 'support'>('all');
  const openSupport = useMemo(
    () => supportMessages.filter((m) => m.status !== 'resolved'),
    [supportMessages],
  );

  const items = useMemo(() => {
    const all = [
      ...pendingVenues.map((v) => ({
        id: `n_reg_${v.id}`,
        kind: 'registration' as const,
        section: 'approvals' as AdminSection,
        title: `Registration Request: ${v.name}`,
        subtitle: `${v.area}, ${v.city} · Owner: ${v.ownerName || 'New submission'}`,
        time: v.createdAtMs,
      })),
      ...pendingInquiries.map((i) => ({
        id: `n_bkg_${i.id}`,
        kind: 'booking' as const,
        section: 'bookings' as AdminSection,
        title: `Booking Request: ${i.venueName}`,
        subtitle: `${i.customerName} · ${formatShortDate(i.eventDate)} (${i.shift})`,
        time: i.createdAtMs,
      })),
      ...openSupport.map((m) => ({
        id: `n_sup_${m.id}`,
        kind: 'support' as const,
        section: 'support' as AdminSection,
        title: `Support Message: ${m.subject}`,
        subtitle: `${m.userName} · ${SUPPORT_CATEGORY_LABELS[m.category]}`,
        time: m.createdAtMs,
      })),
    ].sort((a, b) => b.time - a.time);

    return filter === 'all' ? all : all.filter((i) => i.kind === filter);
  }, [pendingVenues, pendingInquiries, openSupport, filter]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14243A]">Notifications</h1>
          <p className="text-sm text-slate-600 mt-1">
            Central feed of pending Banquet Registrations, Booking Requests, and Support Messages.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onRefresh()}
          className="h-10 px-4 rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-xs font-semibold hover:bg-[#F8F5EF] inline-flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh Alerts
        </button>
      </div>

      <div className="inline-flex rounded-xl border border-[#DFD6C5] bg-white p-1">
        {(
          [
            { id: 'all', label: `All (${pendingVenues.length + pendingInquiries.length + openSupport.length})` },
            { id: 'registration', label: `Registration (${pendingVenues.length})` },
            { id: 'booking', label: `Bookings (${pendingInquiries.length})` },
            { id: 'support', label: `Support (${openSupport.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              filter === tab.id ? 'bg-[#14243A] text-[#D5B477]' : 'text-slate-600 hover:text-[#14243A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E7DFD1] rounded-2xl divide-y divide-slate-100 overflow-hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Bell className="w-7 h-7 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-800">All caught up</p>
            <p className="text-xs text-slate-500">No pending alerts in this category.</p>
          </div>
        ) : (
          items.map((item) => {
            const IconComp =
              item.kind === 'registration' ? Clock : item.kind === 'booking' ? Inbox : Headphones;
            return (
              <div
                key={item.id}
                className="px-5 py-4 flex items-center justify-between gap-4 hover:bg-[#FAF7F2]/60"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-[#FAF7F2] border border-[#E7DFD1] flex items-center justify-center text-[#8C6A2B] shrink-0">
                    <IconComp className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#14243A] truncate">{item.title}</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {item.subtitle} · {formatDateTime(item.time)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(item.section)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#14243A] text-[#D5B477] text-xs font-semibold hover:bg-[#1E3454] shrink-0"
                >
                  Open
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. COMPLAINTS & DISPUTES                                                    */
/* -------------------------------------------------------------------------- */
export function ComplaintsSection({
  messages,
  onRefresh,
  onToast,
}: {
  messages: SupportMessage[];
  onRefresh: () => Promise<void>;
  onToast: (kind: 'ok' | 'err', text: string) => void;
}) {
  const [drafts, setDrafts] = useState<Record<string, { status: SupportStatus; reply: string }>>(
    {},
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const disputes = useMemo(
    () =>
      messages.filter(
        (m) =>
          m.category === 'booking_issue' ||
          m.category === 'pricing_payment' ||
          m.category === 'other',
      ),
    [messages],
  );

  const handleSave = async (msg: SupportMessage) => {
    const draft = drafts[msg.id] ?? { status: msg.status, reply: msg.adminReply };
    setBusyId(msg.id);
    try {
      await updateSupportMessageAdmin(msg.id, draft.status, draft.reply);
      await onRefresh();
      onToast('ok', `Updated dispute "${msg.subject}".`);
    } catch (err) {
      onToast('err', err instanceof Error ? err.message : 'Could not update dispute.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#14243A]">
          Complaints &amp; Disputes
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Escalated booking issues, payment disputes, and general complaints submitted by users.
        </p>
      </div>

      {disputes.length === 0 ? (
        <div className="bg-white border border-[#E7DFD1] rounded-2xl p-12 text-center space-y-2">
          <AlertTriangle className="w-7 h-7 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-800">No complaints or disputes</p>
          <p className="text-xs text-slate-500">
            Booking, pricing/payment, and general dispute reports will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {disputes.map((msg) => {
            const draft = drafts[msg.id] ?? { status: msg.status, reply: msg.adminReply };
            return (
              <div
                key={msg.id}
                className="bg-white border border-[#E7DFD1] rounded-2xl p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-[#14243A]">{msg.subject}</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {msg.userName} ({msg.userEmail || msg.userPhone}) ·{' '}
                      {SUPPORT_CATEGORY_LABELS[msg.category]} · {formatDateTime(msg.createdAtMs)}
                    </p>
                  </div>
                  <span className="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize bg-amber-50 text-amber-800 border border-amber-200">
                    {msg.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-xs text-slate-700 bg-[#FAF7F2] rounded-xl p-3 border border-[#E7DFD1]">
                  {msg.message}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <select
                    value={draft.status}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [msg.id]: { ...draft, status: e.target.value as SupportStatus },
                      }))
                    }
                    className="h-9 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs"
                  >
                    <option value="open">Open</option>
                    <option value="in_review">In Review</option>
                    <option value="resolved">Resolved</option>
                  </select>
                  <input
                    type="text"
                    value={draft.reply}
                    onChange={(e) =>
                      setDrafts((prev) => ({
                        ...prev,
                        [msg.id]: { ...draft, reply: e.target.value },
                      }))
                    }
                    placeholder="Write resolution note..."
                    className="flex-1 min-w-[220px] h-9 px-3 rounded-xl border border-[#DFD6C5] bg-white text-xs"
                  />
                  <button
                    type="button"
                    disabled={busyId === msg.id}
                    onClick={() => void handleSave(msg)}
                    className="h-9 px-4 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Update
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. ADMIN ROLES & PERMISSIONS                                                */
/* -------------------------------------------------------------------------- */
export function RolesPermissionsSection({
  adminEmail,
  users,
}: {
  adminEmail: string;
  users: UserProfile[];
}) {
  const ownersCount = users.filter((u) => u.role === 'owner').length;
  const customersCount = users.filter((u) => u.role === 'customer').length;

  const matrix = [
    { feature: 'Dashboard & Reports', admin: true, owner: false, customer: false },
    { feature: 'Approve / Reject Banquet Registration', admin: true, owner: false, customer: false },
    { feature: 'Register New Banquet (Mobile)', admin: false, owner: true, customer: false },
    { feature: 'Manage Availability Calendar', admin: true, owner: true, customer: false },
    { feature: 'Send Booking Request', admin: false, owner: false, customer: true },
    { feature: 'Confirm / Decline Booking Requests', admin: false, owner: true, customer: false },
    { feature: 'Manage Funds & Banners', admin: true, owner: false, customer: false },
    { feature: 'Reply to Support & Disputes', admin: true, owner: false, customer: false },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#14243A]">
          Admin Roles &amp; Permissions
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Role access matrix for Administrator, Banquet Owner, and Customer accounts.
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3.5">
          <p className="text-xs text-slate-500">Primary Administrator</p>
          <p className="mt-1 text-sm font-semibold text-[#14243A] truncate">{adminEmail}</p>
          <p className="text-[11px] text-emerald-700 font-medium inline-flex items-center gap-1 mt-0.5">
            <ShieldCheck className="w-3.5 h-3.5" /> Full Laptop Console Access
          </p>
        </div>
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3.5">
          <p className="text-xs text-slate-500">Banquet Owners</p>
          <p className="mt-0.5 text-2xl font-bold font-mono text-[#8C6A2B]">{ownersCount}</p>
          <p className="text-[11px] text-slate-500">Mobile Owner Panel access</p>
        </div>
        <div className="bg-white border border-[#E7DFD1] rounded-2xl px-4 py-3.5">
          <p className="text-xs text-slate-500">Customers</p>
          <p className="mt-0.5 text-2xl font-bold font-mono text-[#14243A]">{customersCount}</p>
          <p className="text-[11px] text-slate-500">Mobile Customer App access</p>
        </div>
      </div>

      <div className="bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[#E7DFD1] bg-[#FAF7F2] text-[11px] font-semibold uppercase tracking-wider text-slate-600">
              <th className="py-3 px-5">Capability</th>
              <th className="py-3 px-4 text-center">Administrator</th>
              <th className="py-3 px-4 text-center">Banquet Owner</th>
              <th className="py-3 px-4 text-center">Customer</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {matrix.map((row) => (
              <tr key={row.feature}>
                <td className="py-3 px-5 font-medium text-[#14243A]">{row.feature}</td>
                {[row.admin, row.owner, row.customer].map((allowed, idx) => (
                  <td key={idx} className="py-3 px-4 text-center">
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        allowed
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-50 text-slate-400 border border-slate-200'
                      }`}
                    >
                      {allowed ? 'Allowed' : 'No'}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 10. TERMS & POLICIES                                                        */
/* -------------------------------------------------------------------------- */
const POLICIES_STORAGE_KEY = 'ronaq_admin_policies_v1';

const DEFAULT_POLICIES = {
  terms:
    'Ronaq connects families and event organizers with verified Shade Halls, Marriage Halls, Marquees, and Banquets. Final booking agreements and deposits are handled directly between customers and venue owners.',
  registration:
    'All new Banquets and Shade Halls must be submitted via the mobile app with accurate owner/manager contact numbers, exact map pin coordinates, capacity limits, and genuine venue photos. Listings go live only after Admin approval.',
  cancellation:
    'Cancellation and refund terms depend on each venue’s advance deposit policy. Customers should request cancellations directly through their sent inquiries.',
  privacy:
    'Private owner and manager mobile numbers are restricted to verified administrators and are never displayed publicly on the customer app or landing page.',
};

export function TermsPoliciesSection({ onToast }: { onToast: (k: 'ok' | 'err', t: string) => void }) {
  const [policies, setPolicies] = useState(() => {
    try {
      const raw = window.localStorage.getItem(POLICIES_STORAGE_KEY);
      return raw ? { ...DEFAULT_POLICIES, ...JSON.parse(raw) } : DEFAULT_POLICIES;
    } catch {
      return DEFAULT_POLICIES;
    }
  });

  const handleSave = () => {
    try {
      window.localStorage.setItem(POLICIES_STORAGE_KEY, JSON.stringify(policies));
      onToast('ok', 'Terms & Policies saved in browser.');
    } catch {
      onToast('err', 'Could not save policies.');
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14243A]">
            Terms &amp; Policies
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Maintain platform terms, registration rules, cancellation policy, and privacy notices.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSave}
          className="h-10 px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold hover:bg-[#C4A05D] inline-flex items-center gap-1.5"
        >
          <Save className="w-4 h-4" />
          Save Policies
        </button>
      </div>

      {(
        [
          { key: 'terms', label: 'Terms of Service' },
          { key: 'registration', label: 'Banquet Registration Policy' },
          { key: 'cancellation', label: 'Booking & Cancellation Policy' },
          { key: 'privacy', label: 'Privacy & Contact Protection Policy' },
        ] as const
      ).map((item) => (
        <div key={item.key} className="bg-white border border-[#E7DFD1] rounded-2xl p-5 space-y-2">
          <label className="text-sm font-semibold text-[#14243A] inline-flex items-center gap-2">
            <FileText className="w-4 h-4 text-[#8C6A2B]" />
            {item.label}
          </label>
          <textarea
            rows={4}
            value={policies[item.key]}
            onChange={(e) => setPolicies((prev: typeof DEFAULT_POLICIES) => ({ ...prev, [item.key]: e.target.value }))}
            className="w-full p-3 rounded-xl border border-[#DFD6C5] bg-[#FAF7F2]/40 text-xs text-slate-800 leading-relaxed"
          />
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 11. GENERAL SETTINGS                                                        */
/* -------------------------------------------------------------------------- */
const SETTINGS_STORAGE_KEY = 'ronaq_admin_settings_v1';

const DEFAULT_SETTINGS = {
  platformName: 'Ronaq (رونق)',
  supportEmail: 'orionfxservis@gmail.com',
  supportPhone: '+92 300 0000000',
  defaultCity: 'Karachi',
  currencyCode: 'PKR',
  requireApproval: true,
  maintenanceNotice: '',
};

export function GeneralSettingsSection({
  onToast,
}: {
  onToast: (k: 'ok' | 'err', t: string) => void;
}) {
  const [settings, setSettings] = useState(() => {
    try {
      const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
      return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
      onToast('ok', 'General settings saved.');
    } catch {
      onToast('err', 'Could not save settings.');
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-5 max-w-3xl">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14243A]">
            General Settings
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Platform identity, contact details, and registration workflow preferences.
          </p>
        </div>
        <button
          type="submit"
          className="h-10 px-4 rounded-xl bg-[#D5B477] text-[#14243A] text-xs font-bold hover:bg-[#C4A05D] inline-flex items-center gap-1.5"
        >
          <Settings className="w-4 h-4" />
          Save Settings
        </button>
      </div>

      <div className="bg-white border border-[#E7DFD1] rounded-2xl p-6 grid grid-cols-2 gap-4">
        <label className="space-y-1 text-xs">
          <span className="font-semibold text-slate-700">Platform Name</span>
          <input
            type="text"
            value={settings.platformName}
            onChange={(e) => setSettings((s: typeof DEFAULT_SETTINGS) => ({ ...s, platformName: e.target.value }))}
            className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-semibold text-slate-700">Currency Code</span>
          <input
            type="text"
            value={settings.currencyCode}
            onChange={(e) => setSettings((s: typeof DEFAULT_SETTINGS) => ({ ...s, currencyCode: e.target.value }))}
            className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm font-mono"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-semibold text-slate-700">Support Email</span>
          <input
            type="email"
            value={settings.supportEmail}
            onChange={(e) => setSettings((s: typeof DEFAULT_SETTINGS) => ({ ...s, supportEmail: e.target.value }))}
            className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-semibold text-slate-700">Support Phone</span>
          <input
            type="text"
            value={settings.supportPhone}
            onChange={(e) => setSettings((s: typeof DEFAULT_SETTINGS) => ({ ...s, supportPhone: e.target.value }))}
            className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm font-mono"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span className="font-semibold text-slate-700">Default City</span>
          <input
            type="text"
            value={settings.defaultCity}
            onChange={(e) => setSettings((s: typeof DEFAULT_SETTINGS) => ({ ...s, defaultCity: e.target.value }))}
            className="w-full h-10 px-3 rounded-xl border border-[#DFD6C5] text-sm"
          />
        </label>
        <div className="flex items-center gap-2.5 pt-5">
          <input
            id="req-approval"
            type="checkbox"
            checked={Boolean(settings.requireApproval)}
            onChange={(e) => setSettings((s: typeof DEFAULT_SETTINGS) => ({ ...s, requireApproval: e.target.checked }))}
            className="w-4 h-4 accent-[#14243A]"
          />
          <label htmlFor="req-approval" className="text-xs font-medium text-slate-700">
            Require Admin approval before publishing mobile registrations
          </label>
        </div>
        <label className="space-y-1 text-xs col-span-2">
          <span className="font-semibold text-slate-700">Optional Platform Notice Banner</span>
          <textarea
            rows={2}
            value={settings.maintenanceNotice}
            onChange={(e) => setSettings((s: typeof DEFAULT_SETTINGS) => ({ ...s, maintenanceNotice: e.target.value }))}
            placeholder="Optional notice for admins..."
            className="w-full p-3 rounded-xl border border-[#DFD6C5] text-xs"
          />
        </label>
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* 12. ACTIVITY LOGS                                                           */
/* -------------------------------------------------------------------------- */
export function ActivityLogsSection({
  venues,
  inquiries,
  supportMessages,
  fundEntries,
  banners,
  activityLogs = [],
  loadingLogs = false,
  onRefreshLogs,
}: {
  venues: Venue[];
  inquiries: BookingInquiry[];
  supportMessages: SupportMessage[];
  fundEntries: FundaEntry[];
  banners: PromoBanner[];
  activityLogs?: ActivityLogEntry[];
  loadingLogs?: boolean;
  onRefreshLogs?: () => Promise<void>;
}) {
  const [moduleFilter, setModuleFilter] = useState<
    'all' | 'availability' | 'venue' | 'booking' | 'support' | 'funds' | 'banner'
  >('all');

  const logs = useMemo(() => {
    const persisted = activityLogs.map((a) => {
      const shiftLabel = a.shift === 'day' ? 'Day' : a.shift === 'night' ? 'Night' : '';
      const dateLabel = a.targetDate ? formatShortDate(a.targetDate) : '';
      const targetMeta = [a.venueName, dateLabel, shiftLabel].filter(Boolean).join(' · ');
      const transition =
        a.previousStatus || a.newStatus
          ? `${a.previousStatus || '—'} → ${a.newStatus || '—'}`
          : '';
      return {
        id: `audit_${a.id}`,
        module: (a.module === 'system' ? 'venue' : a.module) as
          | 'availability'
          | 'venue'
          | 'booking'
          | 'support'
          | 'funds'
          | 'banner',
        label: a.module === 'availability' ? 'Availability' : a.module,
        description: [targetMeta, transition].filter(Boolean).join(': ') || a.action,
        meta: [a.note, a.actorEmail ? `By ${a.actorEmail}` : ''].filter(Boolean).join(' · '),
        timestamp: a.createdAtMs,
        isAudit: true,
        previousStatus: a.previousStatus,
        newStatus: a.newStatus,
      };
    });

    const entries = [
      ...persisted,
      ...venues.map((v) => ({
        id: `log_v_${v.id}`,
        module: 'venue' as const,
        label: 'Banquet',
        description: `${v.name} — status: ${v.approvalStatus} (${v.status})`,
        meta: '',
        timestamp: v.updatedAtMs || v.createdAtMs,
        isAudit: false,
        previousStatus: '',
        newStatus: '',
      })),
      ...inquiries.map((i) => ({
        id: `log_i_${i.id}`,
        module: 'booking' as const,
        label: 'Booking',
        description: `${i.customerName} → ${i.venueName} (${i.status})`,
        meta: '',
        timestamp: i.updatedAtMs || i.createdAtMs,
        isAudit: false,
        previousStatus: '',
        newStatus: '',
      })),
      ...supportMessages.map((m) => ({
        id: `log_s_${m.id}`,
        module: 'support' as const,
        label: 'Support',
        description: `${m.userName}: "${m.subject}" (${m.status})`,
        meta: '',
        timestamp: m.updatedAtMs || m.createdAtMs,
        isAudit: false,
        previousStatus: '',
        newStatus: '',
      })),
      ...fundEntries.map((f) => ({
        id: `log_f_${f.id}`,
        module: 'funds' as const,
        label: 'Funds',
        description: `${f.title} (${formatCurrency(f.amount)} · ${f.status})`,
        meta: '',
        timestamp: f.updatedAtMs || f.createdAtMs,
        isAudit: false,
        previousStatus: '',
        newStatus: '',
      })),
      ...banners.map((b) => ({
        id: `log_b_${b.id}`,
        module: 'banner' as const,
        label: 'Banner',
        description: `${b.title} (${b.active ? 'active' : 'hidden'})`,
        meta: '',
        timestamp: b.updatedAtMs || b.createdAtMs,
        isAudit: false,
        previousStatus: '',
        newStatus: '',
      })),
    ].sort((a, b) => b.timestamp - a.timestamp);

    return moduleFilter === 'all' ? entries : entries.filter((e) => e.module === moduleFilter);
  }, [activityLogs, venues, inquiries, supportMessages, fundEntries, banners, moduleFilter]);

  const auditCount = useMemo(
    () => activityLogs.filter((l) => l.module === 'availability').length,
    [activityLogs],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#14243A]">Activity Logs</h1>
          <p className="text-sm text-slate-600 mt-1">
            Audit trail of admin availability corrections plus live platform activity across
            registrations, bookings, funds, banners, and support.
          </p>
        </div>
        {onRefreshLogs && (
          <button
            type="button"
            onClick={() => void onRefreshLogs()}
            className="h-10 px-4 rounded-xl border border-[#DFD6C5] bg-white text-[#14243A] text-xs font-semibold hover:bg-[#F8F5EF] inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
            Refresh Logs
          </button>
        )}
      </div>

      <div className="inline-flex flex-wrap rounded-xl border border-[#DFD6C5] bg-white p-1 gap-0.5">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'availability', label: `Availability (${auditCount})` },
            { id: 'venue', label: 'Banquets' },
            { id: 'booking', label: 'Bookings' },
            { id: 'funds', label: 'Funds' },
            { id: 'banner', label: 'Banners' },
            { id: 'support', label: 'Support' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setModuleFilter(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
              moduleFilter === tab.id
                ? 'bg-[#14243A] text-[#D5B477]'
                : 'text-slate-600 hover:text-[#14243A]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white border border-[#E7DFD1] rounded-2xl divide-y divide-slate-100 overflow-hidden">
        {loadingLogs && moduleFilter === 'availability' ? (
          <p className="p-10 text-center text-sm text-slate-500">Loading audit logs...</p>
        ) : logs.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">No activity recorded yet.</p>
        ) : (
          logs.slice(0, 80).map((log) => (
            <div
              key={log.id}
              className="px-5 py-3 flex flex-wrap items-center justify-between gap-4 text-xs"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <span
                  className={`w-7 h-7 rounded-lg border flex items-center justify-center shrink-0 ${
                    log.isAudit
                      ? 'bg-[#F6EFE1] border-[#E7D8B9] text-[#8C6A2B]'
                      : 'bg-[#FAF7F2] border-[#E7DFD1] text-[#8C6A2B]'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                </span>
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md font-semibold text-[10px] uppercase shrink-0 ${
                        log.isAudit
                          ? 'bg-[#14243A] text-[#D5B477]'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {log.label}
                    </span>
                    <p className="text-slate-900 font-medium truncate">{log.description}</p>
                  </div>
                  {log.meta && <p className="text-[11px] text-slate-500 truncate">{log.meta}</p>}
                </div>
              </div>
              <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap">
                {formatDateTime(log.timestamp)}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
