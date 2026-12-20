import { useEffect, useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Inbox,
  Pencil,
  Phone,
  Plus,
  XCircle,
} from 'lucide-react';
import {
  AvailabilitySlot,
  BookingInquiry,
  EventShift,
  InquiryStatus,
  Venue,
  VenuePrivateContact,
} from '../types';
import { CATEGORY_LABEL, SEATING_LABEL, SHIFT_LABEL } from '../data/showcase';
import {
  formatCurrency,
  formatMonthLabel,
  formatShortDate,
  getDaysInMonth,
  getFirstWeekdayOfMonth,
  getVenueDaySlots,
  pad2,
  parseMonthKey,
  SCHEDULE_MONTHS,
  stepScheduleMonth,
  venueSupportsShift,
  WEEKDAYS,
} from '../lib/dateUtils';
import {
  cancelCustomerInquiry,
  createVenue,
  fetchVenuePrivateContact,
  removeAvailabilitySlot,
  updateInquiryDecision,
  updateVenue,
  upsertAvailabilitySlot,
  VenueFormInput,
} from '../lib/firestoreService';
import { VenueForm } from './VenueForm';
import { VenueImage } from './VenueImage';

type OwnerTab = 'register' | 'venues' | 'calendar' | 'bookings';

interface OwnerPanelProps {
  user: User | null;
  isAdmin: boolean;
  initialTab?: OwnerTab;
  myVenues: Venue[];
  allSlots: AvailabilitySlot[];
  ownerInquiries: BookingInquiry[];
  customerInquiries: BookingInquiry[];
  onSignIn: () => Promise<void>;
  onRefreshData: () => Promise<void>;
  onPreviewVenue: (venue: Venue) => void;
}

export function OwnerPanel({
  user,
  isAdmin,
  initialTab = 'venues',
  myVenues,
  allSlots,
  ownerInquiries,
  customerInquiries,
  onSignIn,
  onRefreshData,
  onPreviewVenue,
}: OwnerPanelProps) {
  const [tab, setTab] = useState<OwnerTab>(initialTab);
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null);
  const [editingPrivateContact, setEditingPrivateContact] =
    useState<VenuePrivateContact | null>(null);

  // Calendar management
  const [calendarVenueId, setCalendarVenueId] = useState<string>(myVenues[0]?.id || '');
  const [calendarMonth, setCalendarMonth] = useState('2026-12');
  const [selectedDay, setSelectedDay] = useState('2026-12-26');
  const [slotEventLabel, setSlotEventLabel] = useState('Private Wedding');
  const [slotBusy, setSlotBusy] = useState(false);

  // Inquiries
  const [inquiryScope, setInquiryScope] = useState<'received' | 'sent'>('received');
  const [quoteDrafts, setQuoteDrafts] = useState<
    Record<string, { amount: string; notes: string }>
  >({});
  const [busyInquiryId, setBusyInquiryId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setTab(initialTab);
    if (initialTab === 'register') setEditingVenue(null);
  }, [initialTab]);

  useEffect(() => {
    if (!editingVenue) {
      setEditingPrivateContact(null);
      return;
    }
    let active = true;
    fetchVenuePrivateContact(editingVenue.id).then((contact) => {
      if (active) setEditingPrivateContact(contact);
    });
    return () => {
      active = false;
    };
  }, [editingVenue]);

  const activeCalendarVenue = useMemo(
    () => myVenues.find((v) => v.id === calendarVenueId) || myVenues[0] || null,
    [myVenues, calendarVenueId],
  );

  const calendarCells = useMemo(() => {
    const { year, monthIndex0 } = parseMonthKey(calendarMonth);
    const totalDays = getDaysInMonth(year, monthIndex0);
    const firstDay = getFirstWeekdayOfMonth(year, monthIndex0);
    const cells: ({ date: string; day: number } | null)[] = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let d = 1; d <= totalDays; d += 1) {
      cells.push({
        date: `${year}-${pad2(monthIndex0 + 1)}-${pad2(d)}`,
        day: d,
      });
    }
    return cells;
  }, [calendarMonth]);

  if (!user) {
    return (
      <div className="px-4 py-10">
        <div className="bg-white border border-[#E7DFD1] rounded-2xl p-6 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-[#14243A] text-[#D5B477] flex items-center justify-center mx-auto">
            <Building2 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-2xl font-semibold text-[#14243A]">
              Banquet Owner Panel
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              Sign in with Google to register your shade hall or banquet, pin your Google Maps
              entrance, manage daytime/night dates, and confirm bookings right from your phone.
            </p>
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="w-full h-12 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-sm font-bold active:scale-[0.99] transition-all"
          >
            Continue with Google
          </button>
        </div>
      </div>
    );
  }

  const handleSaveVenue = async (input: VenueFormInput) => {
    if (editingVenue) {
      await updateVenue(editingVenue.id, editingVenue.ownerId, input);
      setNotice(`Updated "${input.name}" details and location.`);
      setEditingVenue(null);
      setTab('venues');
    } else {
      await createVenue(user.uid, input, isAdmin);
      setNotice(
        isAdmin
          ? `"${input.name}" has been registered and published live.`
          : `"${input.name}" submitted for Admin approval. Once approved on the Laptop Admin Panel, it will go live in the Customer App.`,
      );
      setTab('venues');
    }
    await onRefreshData();
  };

  const handleSetSlotStatus = async (
    venue: Venue,
    date: string,
    shift: EventShift,
    target: 'open' | 'booked' | 'blocked',
  ) => {
    setSlotBusy(true);
    setNotice('');
    try {
      if (target === 'open') {
        await removeAvailabilitySlot(venue.id, date, shift);
        setNotice(
          `Opened ${formatShortDate(date)} (${shift === 'day' ? 'Daytime' : 'Night'}).`,
        );
      } else {
        await upsertAvailabilitySlot({
          venueId: venue.id,
          ownerId: venue.ownerId,
          date,
          shift,
          status: target,
          eventType:
            slotEventLabel.trim() ||
            (target === 'blocked' ? 'Owner Blocked' : 'Direct Booking'),
        });
        setNotice(
          `${target === 'blocked' ? 'Blocked' : 'Booked'} ${formatShortDate(date)} (${shift === 'day' ? 'Daytime' : 'Night'}).`,
        );
      }
      await onRefreshData();
    } finally {
      setSlotBusy(false);
    }
  };

  const handleInquiryAction = async (inquiry: BookingInquiry, status: InquiryStatus) => {
    setBusyInquiryId(inquiry.id);
    setNotice('');
    try {
      const draft = quoteDrafts[inquiry.id];
      const quotedAmount =
        draft && draft.amount !== '' ? Number(draft.amount) : inquiry.quotedAmount;
      const ownerNotes = draft ? draft.notes : inquiry.ownerNotes;

      await updateInquiryDecision({ inquiry, status, quotedAmount, ownerNotes });
      await onRefreshData();
      setNotice(
        status === 'confirmed'
          ? `Confirmed ${inquiry.customerName}'s booking & locked ${formatShortDate(inquiry.eventDate)} (${inquiry.shift}).`
          : `Updated inquiry to ${status}.`,
      );
    } finally {
      setBusyInquiryId(null);
    }
  };

  const handleCustomerCancel = async (inquiryId: string) => {
    setBusyInquiryId(inquiryId);
    try {
      await cancelCustomerInquiry(inquiryId);
      await onRefreshData();
      setNotice('Your pending inquiry was cancelled.');
    } finally {
      setBusyInquiryId(null);
    }
  };

  const visibleInquiries = inquiryScope === 'received' ? ownerInquiries : customerInquiries;

  return (
    <div className="px-4 py-4 space-y-4">
      {/* Compact Mobile Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-semibold text-slate-900 leading-tight truncate">
            Owner Panel
          </h1>
          <p className="text-xs text-slate-500 truncate">
            {user.displayName || user.email}
          </p>
        </div>

        {tab !== 'register' && !editingVenue && (
          <button
            type="button"
            onClick={() => {
              setEditingVenue(null);
              setTab('register');
            }}
            className="h-10 px-3.5 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 active:scale-[0.98] transition-all"
          >
            <Plus className="w-4 h-4" />
            Register
          </button>
        )}
      </div>

      {/* Mobile 2x2 Segmented Bar (Always 44px+ touch targets, never cramped) */}
      <div className="grid grid-cols-4 gap-1 p-1 bg-[#EAE3D5] rounded-xl">
        {(
          [
            { id: 'venues', label: `Halls (${myVenues.length})`, icon: Building2 },
            { id: 'register', label: editingVenue ? 'Edit' : 'Register', icon: Plus },
            { id: 'calendar', label: 'Dates', icon: Calendar },
            { id: 'bookings', label: `Leads (${ownerInquiries.length})`, icon: Inbox },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id !== 'register') setEditingVenue(null);
                setTab(item.id);
              }}
              className={`min-h-[44px] px-1.5 py-1.5 rounded-lg text-[11px] font-semibold flex flex-col items-center justify-center gap-0.5 transition-colors whitespace-nowrap ${
                active ? 'bg-[#14243A] text-[#D5B477] shadow-xs' : 'text-[#14243A]/75'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate max-w-full">{item.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="bg-[#F6EFE1] border border-[#E7D8B9] rounded-xl px-3.5 py-2.5 text-xs text-[#14243A] flex items-start justify-between gap-2">
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="font-semibold text-[#8C6A2B] shrink-0"
          >
            Close
          </button>
        </div>
      )}

      {/* TAB: Register or Edit Banquet */}
      {tab === 'register' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <VenueForm
            initialVenue={editingVenue}
            initialPrivateContact={editingPrivateContact}
            defaultOwnerName={user.displayName || ''}
            defaultOwnerEmail={user.email || ''}
            onSubmit={handleSaveVenue}
            onCancel={() => {
              setEditingVenue(null);
              setTab('venues');
            }}
            submitLabel={
              editingVenue
                ? 'Save Banquet Changes'
                : isAdmin
                  ? 'Register & Publish'
                  : 'Submit for Admin Approval'
            }
          />
        </div>
      )}

      {/* TAB: My Banquets */}
      {tab === 'venues' && (
        <div className="space-y-3">
          {myVenues.length > 0 && (
            <div className="grid grid-cols-3 bg-white border border-slate-200 rounded-2xl divide-x divide-slate-200 text-center py-3">
              <div>
                <p className="text-base font-bold font-mono tabular-nums text-slate-900">
                  {myVenues.length}
                </p>
                <p className="text-[10px] text-slate-500">Halls</p>
              </div>
              <div>
                <p className="text-base font-bold font-mono tabular-nums text-emerald-800">
                  {myVenues.filter((v) => v.approvalStatus === 'approved').length}
                </p>
                <p className="text-[10px] text-slate-500">Live</p>
              </div>
              <div>
                <p className="text-base font-bold font-mono tabular-nums text-amber-700">
                  {ownerInquiries.filter((i) => i.status === 'pending').length}
                </p>
                <p className="text-[10px] text-slate-500">New Leads</p>
              </div>
            </div>
          )}
          {myVenues.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3">
              <p className="font-display text-lg font-semibold text-slate-900">
                No banquets registered yet
              </p>
              <p className="text-xs text-slate-600 leading-relaxed">
                Add your hall details, Google Maps entrance pin, guest capacity, seating, and
                optional price table.
              </p>
              <button
                type="button"
                onClick={() => setTab('register')}
                className="w-full h-11 rounded-xl bg-[#D5B477] hover:bg-[#C4A05D] text-[#14243A] text-xs font-bold"
              >
                Register Your First Banquet
              </button>
            </div>
          ) : (
            myVenues.map((venue) => (
              <div
                key={venue.id}
                className="bg-white border border-[#E7DFD1] rounded-2xl overflow-hidden"
              >
                <div className="p-3.5 flex items-start gap-3">
                  <VenueImage
                    src={venue.gallery[0]}
                    alt={venue.name}
                    className="w-16 h-16 rounded-xl object-cover object-center shrink-0 border border-[#E7DFD1]"
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p
                      className={`text-[11px] font-semibold ${
                        venue.approvalStatus === 'approved'
                          ? 'text-emerald-800'
                          : venue.approvalStatus === 'pending'
                            ? 'text-[#8C6A2B]'
                            : 'text-rose-700'
                      }`}
                    >
                      {venue.approvalStatus === 'approved'
                        ? 'Approved & Live'
                        : venue.approvalStatus === 'pending'
                          ? 'Pending Admin Approval'
                          : 'Needs Revision'}
                    </p>
                    <h2 className="font-display text-base font-semibold text-[#14243A] truncate">
                      {venue.name}
                    </h2>
                    <p className="text-[11px] text-slate-500 truncate">
                      {CATEGORY_LABEL[venue.category]} · {venue.area}, {venue.city}
                    </p>
                    <p className="text-[11px] text-slate-600 font-mono tabular-nums">
                      {venue.minCapacity}–{venue.maxCapacity} guests ·{' '}
                      {venue.sizeSqFt.toLocaleString()} sq ft ·{' '}
                      {SEATING_LABEL[venue.seatingArrangement]}
                    </p>
                  </div>
                </div>

                {venue.approvalStatus === 'rejected' && venue.rejectionReason && (
                  <p className="px-3.5 pb-2.5 text-[11px] text-rose-700">
                    Admin Note: {venue.rejectionReason}
                  </p>
                )}

                <div className="grid grid-cols-3 border-t border-[#F0EAE0] divide-x divide-[#F0EAE0]">
                  <button
                    type="button"
                    onClick={() => onPreviewVenue(venue)}
                    className="min-h-[44px] text-xs font-semibold text-slate-700 active:bg-[#F8F5EF] inline-flex items-center justify-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCalendarVenueId(venue.id);
                      setTab('calendar');
                    }}
                    className="min-h-[44px] text-xs font-semibold text-[#8C6A2B] active:bg-[#F6EFE1] inline-flex items-center justify-center gap-1"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Dates
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingVenue(venue);
                      setTab('register');
                    }}
                    className="min-h-[44px] text-xs font-semibold text-slate-900 active:bg-slate-50 inline-flex items-center justify-center gap-1"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    Edit
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB: Mobile Touch Availability Calendar */}
      {tab === 'calendar' && (
        <div className="space-y-4">
          {!activeCalendarVenue ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-600">
              Register a banquet first to manage its daytime and night calendar.
            </div>
          ) : (
            <>
              <div className="bg-white border border-slate-200 rounded-2xl p-3.5 space-y-2.5">
                <select
                  value={activeCalendarVenue.id}
                  onChange={(e) => setCalendarVenueId(e.target.value)}
                  aria-label="Select banquet venue"
                  className="w-full h-11 px-3 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900"
                >
                  {myVenues.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({SHIFT_LABEL[v.shiftAvailability]})
                    </option>
                  ))}
                </select>

                <div className="flex items-center justify-between border border-slate-300 rounded-xl bg-white overflow-hidden">
                  <button
                    type="button"
                    disabled={calendarMonth === SCHEDULE_MONTHS[0].key}
                    onClick={() => setCalendarMonth((m) => stepScheduleMonth(m, -1))}
                    aria-label="Previous month"
                    className="h-11 w-11 flex items-center justify-center active:bg-slate-100 disabled:opacity-30"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <span className="text-sm font-semibold tabular-nums whitespace-nowrap">
                    {formatMonthLabel(calendarMonth)}
                  </span>
                  <button
                    type="button"
                    disabled={calendarMonth === SCHEDULE_MONTHS[SCHEDULE_MONTHS.length - 1].key}
                    onClick={() => setCalendarMonth((m) => stepScheduleMonth(m, 1))}
                    aria-label="Next month"
                    className="h-11 w-11 flex items-center justify-center active:bg-slate-100 disabled:opacity-30"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>

                {/* Smooth 13-month selector strip (Dec 26 - Dec 27) */}
                <div className="w-full max-w-full overflow-x-auto overscroll-x-contain touch-pan-x flex flex-nowrap items-center gap-1.5 pt-0.5 no-scrollbar">
                  {SCHEDULE_MONTHS.map((m) => (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => setCalendarMonth(m.key)}
                      className={`h-8 px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap border shrink-0 tabular-nums ${
                        calendarMonth === m.key
                          ? 'border-[#14243A] bg-[#14243A] text-[#D5B477]'
                          : 'border-[#E7DFD1] bg-[#F8F5EF] text-[#14243A]'
                      }`}
                    >
                      {m.shortLabel}
                    </button>
                  ))}
                </div>
              </div>

              {/* 7-Column Touch Date Grid */}
              <div className="bg-white border border-[#E7DFD1] rounded-2xl p-3.5">
                <div className="grid grid-cols-7 gap-1 mb-1.5 text-center text-[10px] font-semibold text-slate-500">
                  {WEEKDAYS.map((wd) => (
                    <div key={wd} className="py-1">
                      {wd.slice(0, 2)}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {calendarCells.map((cell, idx) => {
                    if (!cell) return <div key={`e_${idx}`} className="h-11" />;
                    const info = getVenueDaySlots(activeCalendarVenue, cell.date, allSlots);
                    const selected = cell.date === selectedDay;
                    const style =
                      info.state === 'booked'
                        ? 'bg-rose-50 border-rose-200 text-rose-900'
                        : info.state === 'blocked'
                          ? 'bg-slate-100 border-slate-300 text-slate-700'
                          : info.state === 'partial'
                            ? 'bg-amber-50 border-amber-200 text-amber-950'
                            : 'bg-emerald-50/70 border-emerald-200 text-emerald-950';
                    return (
                      <button
                        key={cell.date}
                        type="button"
                        onClick={() => setSelectedDay(cell.date)}
                        className={`h-11 rounded-lg border flex flex-col items-center justify-center ${style} ${
                          selected ? 'ring-2 ring-[#14243A]' : ''
                        }`}
                      >
                        <span className="text-xs font-semibold font-mono tabular-nums leading-none">
                          {cell.day}
                        </span>
                        <span className="text-[9px] leading-none mt-1">
                          {info.state === 'booked'
                            ? 'Booked'
                            : info.state === 'blocked'
                              ? 'Block'
                              : info.state === 'partial'
                                ? '1/2'
                                : 'Open'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Date Shift Controls: Available / Booked / Blocked */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                <div>
                  <p className="text-[11px] text-slate-500">Manage Selected Date</p>
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    {formatShortDate(selectedDay)}
                  </h3>
                </div>

                <input
                  type="text"
                  value={slotEventLabel}
                  onChange={(e) => setSlotEventLabel(e.target.value)}
                  placeholder="Event name or block reason (e.g., Maintenance)..."
                  maxLength={60}
                  className="w-full h-10 px-3 rounded-xl border border-slate-300 text-xs"
                />

                {(['day', 'night'] as const).map((shift) => {
                  const supported = venueSupportsShift(activeCalendarVenue, shift);
                  const info = getVenueDaySlots(activeCalendarVenue, selectedDay, allSlots);
                  const existingSlot = shift === 'day' ? info.daySlot : info.nightSlot;
                  const currentStatus = existingSlot ? existingSlot.status : 'open';
                  return (
                    <div
                      key={shift}
                      className="p-3 rounded-xl border border-slate-200 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {shift === 'day' ? 'Daytime Shift' : 'Night Shift'}
                        </p>
                        <span className="text-[11px] text-slate-500 truncate">
                          {!supported
                            ? 'Not offered'
                            : existingSlot
                              ? `${existingSlot.status === 'blocked' ? 'Blocked' : 'Booked'} · ${existingSlot.eventType || 'Reserved'}`
                              : 'Available'}
                        </span>
                      </div>
                      {supported && (
                        <div className="grid grid-cols-3 gap-1.5">
                          <button
                            type="button"
                            disabled={slotBusy}
                            onClick={() =>
                              handleSetSlotStatus(activeCalendarVenue, selectedDay, shift, 'open')
                            }
                            className={`h-10 rounded-xl text-xs font-semibold border transition-colors ${
                              currentStatus === 'open'
                                ? 'border-emerald-900 bg-emerald-900 text-white'
                                : 'border-slate-200 bg-white text-slate-700'
                            }`}
                          >
                            Available
                          </button>
                          <button
                            type="button"
                            disabled={slotBusy}
                            onClick={() =>
                              handleSetSlotStatus(activeCalendarVenue, selectedDay, shift, 'booked')
                            }
                            className={`h-10 rounded-xl text-xs font-semibold border transition-colors ${
                              currentStatus === 'booked'
                                ? 'border-rose-700 bg-rose-700 text-white'
                                : 'border-slate-200 bg-white text-rose-700'
                            }`}
                          >
                            Booked
                          </button>
                          <button
                            type="button"
                            disabled={slotBusy}
                            onClick={() =>
                              handleSetSlotStatus(
                                activeCalendarVenue,
                                selectedDay,
                                shift,
                                'blocked',
                              )
                            }
                            className={`h-10 rounded-xl text-xs font-semibold border transition-colors ${
                              currentStatus === 'blocked'
                                ? 'border-slate-800 bg-slate-800 text-white'
                                : 'border-slate-200 bg-white text-slate-700'
                            }`}
                          >
                            Blocked
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB: Bookings & Inquiries */}
      {tab === 'bookings' && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/75 rounded-xl">
            <button
              type="button"
              onClick={() => setInquiryScope('received')}
              className={`min-h-[40px] text-xs font-semibold rounded-lg ${
                inquiryScope === 'received' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              Received ({ownerInquiries.length})
            </button>
            <button
              type="button"
              onClick={() => setInquiryScope('sent')}
              className={`min-h-[40px] text-xs font-semibold rounded-lg ${
                inquiryScope === 'sent' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
              }`}
            >
              My Sent ({customerInquiries.length})
            </button>
          </div>

          {visibleInquiries.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
              No booking inquiries in this list yet.
            </div>
          ) : (
            <div className="space-y-3">
              {visibleInquiries.map((inq) => {
                const draft = quoteDrafts[inq.id] ?? {
                  amount: inq.quotedAmount ? String(inq.quotedAmount) : '',
                  notes: inq.ownerNotes || '',
                };
                const isTerminal = inq.status === 'declined' || inq.status === 'cancelled';

                return (
                  <div
                    key={inq.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[11px] text-slate-500 truncate">
                          {inq.venueName} · {inq.eventType}
                        </p>
                        <h3 className="text-sm font-semibold text-slate-900">{inq.customerName}</h3>
                        <p className="text-[11px] text-slate-600 font-mono tabular-nums mt-0.5">
                          {formatShortDate(inq.eventDate)} ·{' '}
                          {inq.shift === 'day' ? 'Daytime' : 'Night'} · {inq.guestCount} guests
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-semibold uppercase shrink-0 ${
                          inq.status === 'confirmed'
                            ? 'text-emerald-800'
                            : inq.status === 'pending'
                              ? 'text-amber-700'
                              : 'text-rose-700'
                        }`}
                      >
                        {inq.status}
                      </span>
                    </div>

                    <a
                      href={`tel:${inq.customerPhone}`}
                      className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-[#14243A]"
                    >
                      <Phone className="w-3.5 h-3.5 text-[#8C6A2B]" />
                      {inq.customerPhone}
                    </a>

                    {inq.message && (
                      <p className="text-xs text-slate-700 bg-[#F8F5EF] rounded-xl p-3">
                        &ldquo;{inq.message}&rdquo;
                      </p>
                    )}

                    {inquiryScope === 'received' ? (
                      <div className="space-y-2 pt-2 border-t border-[#F0EAE0]">
                        <div className="grid grid-cols-2 gap-2">
                          <input
                            type="number"
                            min={0}
                            disabled={isTerminal && !isAdmin}
                            value={draft.amount}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [inq.id]: { ...draft, amount: e.target.value },
                              }))
                            }
                            placeholder="Quote (Rs.)"
                            className="h-10 px-3 rounded-xl border border-slate-300 text-xs font-mono tabular-nums"
                          />
                          <input
                            type="text"
                            disabled={isTerminal && !isAdmin}
                            value={draft.notes}
                            onChange={(e) =>
                              setQuoteDrafts((prev) => ({
                                ...prev,
                                [inq.id]: { ...draft, notes: e.target.value },
                              }))
                            }
                            placeholder="Quote note..."
                            className="h-10 px-3 rounded-xl border border-slate-300 text-xs"
                          />
                        </div>
                        {(!isTerminal || isAdmin) && (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              disabled={busyInquiryId === inq.id}
                              onClick={() => handleInquiryAction(inq, 'confirmed')}
                              className="h-11 rounded-xl bg-[#14243A] text-[#D5B477] text-xs font-semibold inline-flex items-center justify-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Confirm
                            </button>
                            <button
                              type="button"
                              disabled={busyInquiryId === inq.id}
                              onClick={() => handleInquiryAction(inq, 'declined')}
                              className="h-11 rounded-xl border border-rose-200 text-rose-700 text-xs font-semibold inline-flex items-center justify-center gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Decline
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F0EAE0] text-xs">
                        <span className="text-slate-600">
                          {inq.quotedAmount > 0 && (
                            <strong className="font-mono text-[#14243A] mr-2">
                              Quote: {formatCurrency(inq.quotedAmount)}
                            </strong>
                          )}
                          {inq.ownerNotes}
                        </span>
                        {inq.status === 'pending' && (
                          <button
                            type="button"
                            disabled={busyInquiryId === inq.id}
                            onClick={() => handleCustomerCancel(inq.id)}
                            className="h-10 px-3 rounded-lg border border-rose-200 text-rose-700 font-semibold shrink-0"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
