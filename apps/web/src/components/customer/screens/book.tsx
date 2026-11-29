'use client';

import type {
  BookingRecipientRelationName,
  CustomerBookingAvailabilityResponse,
  CustomerBookingBranchesResponse,
  CustomerBookingBranchResponse,
  CustomerBookingDetail,
  CustomerBookingEmployeesResponse,
} from '@lucy-spa/contracts';
import {
  Band,
  Button,
  buttonClass,
  Field,
  flipSignature,
  FlipTracker,
  Icon,
  Notice,
  PillSelect,
  PublicMain,
  Skeleton,
  Steps,
  TextInput,
  useOptionalToast,
  useStepSlide,
  useUrlState,
} from '@lucy-spa/ui';
import Link from 'next/link';
import { CTA_SHEEN } from '../../../lib/cta';
import { NAV_TRANSITION } from '../../../lib/nav-transition';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { fill } from '../../../i18n/customer';
import { getSiteText } from '../../../i18n/site';
import { ApiError } from '../../../lib/api/client';
import {
  availabilityQuery,
  createRequest,
  customerErrorMessage,
  emptyDraft,
  formatDateTime,
  formatVndRange,
  moveService,
  peopleProblem,
  RETRY_TIME_CODES,
  SELF,
  toggleService,
  type BookingDraft,
  type Person,
} from '../../../lib/customer/booking';
import {
  cachedRead,
  invalidateCachedReads,
  peekCachedRead,
} from '../../../lib/customer/fetch-cache';
import { formatBusinessDate } from '../../../lib/customer/invoice';
import {
  bookingPrefillFromSearch,
  bookingTotals,
  formatFixedTotal,
  groupKeyOfService,
  pickServices,
  prefillBranchId,
  prefillDate,
  preselectServiceIds,
  serviceCodesFromSearch,
  type BookingPrefill,
  type BranchService,
} from '../../../lib/customer/booking-view';
import { Breadcrumb } from '../../public/breadcrumb';
import { ChangeFlash } from '../../shop/change-flash';
import { BookingCalendar } from '../booking-calendar';
import {
  ServicePicker,
  SummaryBar,
  SummaryContent,
  SummarySheet,
  useServiceExtras,
} from '../booking-services';
import { useCustomer } from '../session';
import { formatSlotTime } from '../member-format';
import { useUnsavedGuard } from '../unsaved-guard';

const STEPS = ['services', 'guests', 'when', 'confirm'] as const;
type Step = (typeof STEPS)[number];
const OTHER_RELATIONS: Exclude<BookingRecipientRelationName, 'SELF'>[] = [
  'CHILD',
  'FAMILY',
  'OTHER',
];

/**
 * Loads data for a step; `key` changes re-run it. Errors are rendered by the caller. With `cache` (the read's own address: it never depends on the language, both names are in the answer) the read
 * goes through the member area's shared request cache, and a recent answer is painted before the browser paints: a change of language remounts this screen, which used to show "Loading…" in the
 * services card until the branches and services were read again (frame trace, Owner 2026-10-26). The answer is applied in a layout effect, not during render, so the first render still matches the server's.
 */
function useLoad<T>(load: (() => Promise<T>) | null, key: string, cache?: string) {
  const [state, setState] = useState<{ data: T | null; error: unknown; loading: boolean }>({
    data: null,
    error: null,
    // Something to load: the first paint already says so (no empty flash).
    loading: load !== null,
  });
  const [attempt, setAttempt] = useState(0);
  useLayoutEffect(() => {
    if (!load) return;
    let active = true;
    const recent = cache ? peekCachedRead<T>(cache) : undefined;
    if (recent !== undefined) {
      setState({ data: recent, error: null, loading: false });
      return;
    }
    setState({ data: null, error: null, loading: true });
    (cache ? cachedRead(cache, load) : load())
      .then((data) => active && setState({ data, error: null, loading: false }))
      .catch((error: unknown) => active && setState({ data: null, error, loading: false }));
    return () => {
      active = false;
    };
    // `key` captures every input of `load`.
  }, [key, attempt]);
  return {
    ...state,
    retry: () => {
      if (cache) invalidateCachedReads(cache);
      setAttempt((value) => value + 1);
    },
  };
}

/** What the summary card (desktop) and the action bar (phone) offer: the same two buttons, primary last. */
interface StepNav {
  back: (() => void) | null;
  nextLabel: string;
  canContinue: boolean;
  pending: boolean;
  onNext: () => void;
}

/** The step lives in the address bar (`?step=`), so Back/Forward move between steps and a reload stays on the step (wig book.tsx:120). */
const STEP_URL_DEFAULTS = { step: 'services' };

/** The choices of an unfinished booking are kept for this tab, so a reload (or Back into the flow) finds them again. */
const DRAFT_STORAGE_KEY = 'ls-book-draft';

function isDraft(value: unknown): value is BookingDraft {
  if (typeof value !== 'object' || value === null) return false;
  const draft = value as Record<string, unknown>;
  const strings = (list: unknown) =>
    Array.isArray(list) && list.every((item) => typeof item === 'string');
  return (
    typeof draft['branchId'] === 'string' &&
    typeof draft['date'] === 'string' &&
    typeof draft['startTime'] === 'string' &&
    strings(draft['serviceIds']) &&
    strings(draft['recipientOf']) &&
    strings(draft['staffOf']) &&
    Array.isArray(draft['people'])
  );
}

function storedDraft(): BookingDraft {
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    const value: unknown = raw ? JSON.parse(raw) : null;
    return isDraft(value) ? value : emptyDraft();
  } catch {
    return emptyDraft();
  }
}

function keepDraft(draft: BookingDraft | null): void {
  try {
    if (draft) window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    else window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Storage blocked (private window): the flow works, only a reload forgets the choices.
  }
}

/** The furthest step the choices allow: a reload or a shared address never opens a step whose earlier choices are missing. */
function furthestStep(draft: BookingDraft): Step {
  if (draft.serviceIds.length === 0) return 'services';
  if (peopleProblem(draft) !== null) return 'guests';
  if (!draft.date || !draft.startTime) return 'when';
  return 'confirm';
}

/**
 * "Đặt lịch": four visible steps (services, guests, staff and time, confirm) over the same data and rules as before:
 * the server plans, re-checks under locks and confirms (O4); this screen only collects choices. The services may
 * be preselected from `?service=CODE` (the "Đặt lịch" buttons of the public pages).
 */
export function BookScreen() {
  const { api, t, locale, base, sessionLost } = useCustomer();
  const toast = useOptionalToast();
  const [url, setUrl] = useUrlState(STEP_URL_DEFAULTS);
  // The first render is the server's (an empty draft); the tab's stored draft is restored in a layout effect, before the browser paints
  // (reading sessionStorage during render made the hydrated page differ from the server's: React #418).
  const [chosenDraft, setDraft] = useState<BookingDraft>(emptyDraft);
  useLayoutEffect(() => {
    setDraft(storedDraft());
  }, []);
  // A failed confirmation and "Continue used while something is missing" belong to the step they happened on.
  const [failure, setFailure] = useState<{ step: Step; text: string } | null>(null);
  const [askedAt, setAskedAt] = useState<Step | null>(null);
  const [pending, setPending] = useState(false);
  const [created, setCreated] = useState<CustomerBookingDetail | null>(null);
  const idempotencyKey = useRef<string>('');
  const heading = useRef<HTMLHeadingElement>(null);
  const slide = useRef<HTMLDivElement>(null);
  const preselected = useRef(false);
  // The branch, the day and the start time a booking link named (the website chat's link); applied once each.
  const prefill = useRef<BookingPrefill | null>(null);
  const branchPrefilled = useRef(false);
  const timePrefill = useRef<string | null>(null);
  const [serviceQuery, setServiceQuery] = useState('');
  // The group in view on the first step ('' = the first group): one group at a time; a search looks through every group and never touches the chosen services.
  const [categoryFilter, setCategoryFilter] = useState('');
  // The search box empties itself (a new key) when a group is chosen while a search is on.
  const [searchKey, setSearchKey] = useState(0);
  // The phone's summary sheet.
  const [sheetOpen, setSheetOpen] = useState(false);
  const extras = useServiceExtras(locale);
  const site = getSiteText(locale);

  const branches = useLoad(
    () => api.get<CustomerBookingBranchesResponse>('/api/v1/me/booking/branches'),
    'branches',
    '/api/v1/me/booking/branches',
  );
  const linked = () => {
    prefill.current ??= bookingPrefillFromSearch(window.location.search);
    return prefill.current;
  };
  const onlyBranch = branches.data?.branches.length === 1 ? branches.data.branches[0] : undefined;
  // One active branch: no question to ask. The branch is derived in render, not set by an effect (rbp book.tsx:153-156).
  const draft: BookingDraft =
    chosenDraft.branchId || !onlyBranch ? chosenDraft : { ...chosenDraft, branchId: onlyBranch.id };
  // The step the address asks for, held back to the furthest one the choices allow.
  const askedStep: Step = (STEPS as readonly string[]).includes(String(url.step))
    ? (url.step as Step)
    : 'services';
  const step: Step = STEPS[
    Math.min(STEPS.indexOf(askedStep), STEPS.indexOf(furthestStep(draft)))
  ] as Step;
  // The step slides in along the direction of the sequence (C17, G3: feedback through useMotion); also on Back/Forward.
  useStepSlide(slide, STEPS.indexOf(step));
  // Unsent choices: kept for this tab, and the visitor is asked before leaving the page (never after the booking is made).
  const dirty =
    created === null &&
    !pending &&
    (chosenDraft.serviceIds.length > 0 || chosenDraft.people.length > 1 || chosenDraft.date !== '');
  useEffect(() => keepDraft(dirty ? chosenDraft : null), [dirty, chosenDraft]);
  useUnsavedGuard(dirty, t.book.leaveBooking, { onLeave: () => keepDraft(null) });
  // The new step's heading takes the focus (after a button or Back/Forward), not on the first paint.
  const shownStep = useRef(step);
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    heading.current?.focus();
  }, [step]);
  useEffect(() => {
    // A link that names a branch chooses it (when the customer has more than one to choose from).
    if (branchPrefilled.current || !branches.data || branches.data.branches.length < 2) return;
    branchPrefilled.current = true;
    const id = prefillBranchId(linked().branchCode, branches.data.branches);
    if (id) setDraft((current) => (current.branchId ? current : { ...current, branchId: id }));
  }, [branches.data]);
  const branch = useLoad(
    draft.branchId
      ? () =>
          api.get<CustomerBookingBranchResponse>(`/api/v1/me/booking/branches/${draft.branchId}`)
      : null,
    `branch:${draft.branchId}`,
    `/api/v1/me/booking/branches/${draft.branchId}`,
  );
  const needsStaff = step === 'when' || step === 'confirm';
  const staffKey = draft.serviceIds.join(',');
  const staff = useLoad(
    draft.branchId && staffKey && needsStaff
      ? () =>
          api.get<CustomerBookingEmployeesResponse>(
            `/api/v1/me/booking/branches/${draft.branchId}/employees`,
            { serviceIds: staffKey },
          )
      : null,
    `staff:${draft.branchId}:${staffKey}:${needsStaff}`,
  );
  const [timesAttempt, setTimesAttempt] = useState(0);
  const times = useLoad(
    step === 'when' && draft.date
      ? () =>
          api.get<CustomerBookingAvailabilityResponse>(
            '/api/v1/me/booking/availability',
            availabilityQuery(draft),
          )
      : null,
    `times:${JSON.stringify(availabilityQuery(draft))}:${step}:${timesAttempt}`,
  );

  const update = (change: (current: BookingDraft) => BookingDraft) =>
    setDraft((current) => change(current));

  // The services named by `?service=` are chosen once, when the branch's services arrive.
  useEffect(() => {
    if (preselected.current || !branch.data) return;
    preselected.current = true;
    // The linked day (inside the bookable range) and start time wait for the "when" step, where the times are loaded.
    const day = prefillDate(linked().date, branch.data.firstDate, branch.data.lastDate);
    if (day) {
      timePrefill.current = linked().time;
      update((current) => (current.date ? current : { ...current, date: day }));
    }
    const ids = preselectServiceIds(
      serviceCodesFromSearch(window.location.search),
      branch.data.services,
    );
    if (ids.length > 0) {
      update((current) =>
        ids.reduce(
          (next, id) => (next.serviceIds.includes(id) ? next : toggleService(next, id)),
          current,
        ),
      );
      // The list opens on the tab of the first linked service, so the row that was asked for is in view and marked.
      const key = groupKeyOfService(branch.data.services, locale, ids[0] ?? '');
      if (key) setCategoryFilter(key);
    }
  }, [branch.data]);

  // The linked start time is chosen once, when the times of the linked day arrive and it is one of them.
  useEffect(() => {
    const wanted = timePrefill.current;
    if (wanted === null || !times.data || times.data.date !== draft.date) return;
    timePrefill.current = null;
    if (times.data.starts.includes(wanted)) {
      update((current) => (current.startTime ? current : { ...current, startTime: wanted }));
    }
  }, [times.data]);

  const servicesById = useMemo(
    () => new Map((branch.data?.services ?? []).map((service) => [service.id, service])),
    [branch.data],
  );
  const serviceLabel = (service: BranchService) =>
    locale === 'vi' ? service.nameVi : service.nameEn;
  // The search is matched once per service and the groups are built once per change of list, query or group (rbp book.tsx:478-493).
  const pick = useMemo(
    () => pickServices(branch.data?.services ?? [], locale, serviceQuery, categoryFilter),
    [branch.data, serviceQuery, categoryFilter, locale],
  );
  const selectedIds = new Set(draft.serviceIds);
  const serviceName = (id: string) => {
    const service = servicesById.get(id);
    return service ? serviceLabel(service) : '';
  };
  const chosen = draft.serviceIds.flatMap((id) => {
    const service = servicesById.get(id);
    return service ? [service] : [];
  });
  const totals = bookingTotals(chosen);
  const staffName = (index: number) => {
    const choice = draft.staffOf[index];
    if (!choice || choice === 'ANY') return t.book.anyStaff;
    return (
      staff.data?.services[index]?.employees.find((employee) => employee.id === choice)
        ?.displayName ?? ''
    );
  };
  const personLabel = (key: string) => {
    const person = draft.people.find((entry) => entry.key === key);
    if (!person || person.relation === 'SELF') return t.book.self;
    return `${person.name || '—'} (${t.book.relations[person.relation]})`;
  };
  const priceText = (service: BranchService) =>
    `${formatVndRange(service.priceMinVnd, service.priceMaxVnd, locale)}${
      service.pricingUnit === 'PER_NAIL' ? ` ${t.book.perNail}` : ''
    }`;

  /**
   * Removes a guest at once and offers to bring them back for 8 s ("Hoàn tác" in the toast, wig book.tsx:896): the guest returns to
   * the same place, with the services that were theirs (those that still point at "myself" because of the removal).
   */
  function removePerson(person: Person) {
    const position = chosenDraft.people.findIndex((entry) => entry.key === person.key);
    const theirs = chosenDraft.recipientOf.map((key) => key === person.key);
    update((current) => ({
      ...current,
      people: current.people.filter((entry) => entry.key !== person.key),
      recipientOf: current.recipientOf.map((key) => (key === person.key ? SELF.key : key)),
    }));
    toast?.push({
      tone: 'info',
      message: fill(t.book.guestRemoved, {
        name: person.name.trim() || t.book.relations[person.relation],
      }),
      action: {
        label: t.book.undo,
        onAction: () =>
          update((current) => {
            if (current.people.some((entry) => entry.key === person.key)) return current;
            const people = [...current.people];
            people.splice(Math.min(Math.max(position, 0), people.length), 0, person);
            return {
              ...current,
              people,
              recipientOf: current.recipientOf.map((key, at) =>
                theirs[at] && key === SELF.key ? person.key : key,
              ),
            };
          }),
      },
    });
  }

  // A step change is a new history entry (Back returns to the previous step); the heading focus follows the step (effect above).
  function go(next: Step) {
    if (next === 'confirm') idempotencyKey.current = crypto.randomUUID();
    setSheetOpen(false);
    setUrl({ step: next });
  }

  async function confirm() {
    if (pending) return;
    // A confirm step opened by a reload has no key yet: one is made here, and a retry reuses it.
    if (!idempotencyKey.current) idempotencyKey.current = crypto.randomUUID();
    setPending(true);
    setFailure(null);
    try {
      // The same key on a retry returns the same booking instead of a duplicate.
      const booking = await api.post<CustomerBookingDetail>(
        '/api/v1/me/bookings',
        createRequest(draft, idempotencyKey.current),
      );
      keepDraft(null);
      // The member's booking lists change with it.
      invalidateCachedReads('/api/v1/me/bookings');
      setCreated(booking);
    } catch (error) {
      const text = customerErrorMessage(error, t);
      if (error instanceof ApiError && RETRY_TIME_CODES.has(error.code)) {
        update((current) => ({ ...current, startTime: '' }));
        setTimesAttempt((value) => value + 1);
        setFailure({ step: 'when', text });
        setUrl({ step: 'when' }, { replace: true });
      } else {
        setFailure({ step: 'confirm', text });
      }
    } finally {
      setPending(false);
    }
  }

  const minutes = (value: number) => fill(t.book.estimate, { minutes: value });

  if (created) {
    return (
      <PublicMain className="ls-main-tall">
        <Band tone="page" className="ls-bk-done">
          <div className="ls-bk-solo">
            <div className="ls-bk-col">
              <section className="ls-bk-done-card" aria-labelledby="book-done-title">
                <span className="ls-bk-done-mark" aria-hidden="true">
                  <Icon name="check" size={32} />
                </span>
                <div className="ls-bk-done-head" aria-live="polite">
                  <h1 id="book-done-title" ref={heading} tabIndex={-1} className="ls-bk-title">
                    {t.book.successTitle}
                  </h1>
                  <p>{fill(t.book.successIntro, { code: created.code })}</p>
                </div>
                <dl className="ls-bk-facts">
                  <div>
                    <dt>{t.book.when}</dt>
                    <dd>{formatDateTime(created.startsAt, created.branch.timezone, locale)}</dd>
                  </div>
                  <div>
                    <dt>{t.book.branch}</dt>
                    <dd>{created.branch.name}</dd>
                  </div>
                  {created.lines.map((line) => (
                    <div key={`${line.serviceNameVi}-${line.employee.displayName}`}>
                      <dt>{locale === 'vi' ? line.serviceNameVi : line.serviceNameEn}</dt>
                      <dd>{line.employee.displayName}</dd>
                    </div>
                  ))}
                </dl>
                <div className="ls-bk-done-actions">
                  <Link
                    className={buttonClass('primary')}
                    href={`${base}/bookings/${created.id}`}
                    transitionTypes={NAV_TRANSITION}
                  >
                    {t.book.viewBooking}
                  </Link>
                  <Link
                    className={buttonClass('secondary')}
                    href={`/${locale}`}
                    transitionTypes={NAV_TRANSITION}
                  >
                    {t.book.toHome}
                  </Link>
                  <button
                    type="button"
                    className="ls-bk-link"
                    onClick={() => {
                      setCreated(null);
                      setDraft(emptyDraft());
                      preselected.current = true;
                      go('services');
                    }}
                  >
                    {t.book.bookAnother}
                  </button>
                </div>
                <p className="ls-bk-done-note">{t.book.priceNote}</p>
              </section>
            </div>
          </div>
        </Band>
      </PublicMain>
    );
  }

  const loadError = (error: unknown, retry: () => void) =>
    error ? (
      <Notice tone="danger">
        <p>{customerErrorMessage(error, t)}</p>
        <Button variant="secondary" onClick={retry}>
          {t.common.reload}
        </Button>
      </Notice>
    ) : null;
  const loading = (
    <div role="status">
      <span className="ls-hint">{t.common.loading}</span>
      <Skeleton lines={3} />
    </div>
  );

  const staffReady =
    Boolean(staff.data) &&
    draft.serviceIds.every(
      (_, position) => (staff.data?.services[position]?.employees.length ?? 0) > 0,
    );
  // What still stops the step, in words (null = the step can go on). The button stays usable and says this when used (wig book.tsx:394).
  const missing =
    step === 'services'
      ? draft.serviceIds.length > 0 && chosen.length === draft.serviceIds.length
        ? null
        : t.book.missing.services
      : step === 'guests'
        ? peopleProblem(draft) === null
          ? null
          : t.book.recipientNameRequired
        : step === 'when'
          ? !staffReady && staff.data
            ? t.book.missing.staff
            : staffReady &&
                Boolean(
                  draft.date && draft.startTime && times.data?.starts.includes(draft.startTime),
                )
              ? null
              : t.book.missing.when
          : null;
  const index = STEPS.indexOf(step);
  const nav: StepNav = {
    back: index > 0 ? () => go(STEPS[index - 1] as Step) : null,
    // The button names the next step ("Chọn khách"), not a generic "Tiếp tục" (wig customer.ts:10).
    nextLabel: step === 'confirm' ? t.book.confirm : t.book.nextTo[step],
    canContinue: missing === null,
    pending: step === 'confirm' && pending,
    onNext: () => {
      if (missing !== null) {
        // The reason shows under the step heading, which takes the focus so it is read out and in view; it goes away by itself
        // once the choice is made (derived from `missing`, not stored).
        setAskedAt(step);
        heading.current?.focus();
        return;
      }
      if (step === 'confirm') void confirm();
      else go(STEPS[index + 1] as Step);
    },
  };

  const fixedTotal = formatFixedTotal(totals, locale);
  const totalLine = fixedTotal ?? (totals.hasPerNail ? t.book.perNailOnly : '—');
  const totalNote = fixedTotal !== null && totals.hasPerNail ? t.book.plusPerNail : null;

  /** Back (outline) and the step's primary button (filled, with its arrow), in that order; a page has them under the main card and, on steps 1 and 3 from 1024 px, in the aside. */
  const stepButtons = (
    <>
      {nav.back ? (
        <Button variant="secondary" disabled={pending} onClick={nav.back}>
          <Icon name="arrow-left" aria-hidden="true" />
          {t.common.back}
        </Button>
      ) : null}
      <Button variant="primary" className={CTA_SHEEN} loading={nav.pending} onClick={nav.onNext}>
        {nav.pending ? (
          t.book.confirming
        ) : (
          <>
            {nav.nextLabel}
            {step === 'confirm' ? null : <Icon name="arrow-right" aria-hidden="true" />}
          </>
        )}
      </Button>
    </>
  );

  const branchName = branch.data?.branch.name ?? '';
  const uses = new Set(draft.recipientOf.slice(0, draft.serviceIds.length)).size;
  const choosing = chosen.map((service) => ({
    id: service.id,
    name: serviceLabel(service),
    minutes: service.durationMinutes,
    price: priceText(service),
  }));

  /** The chosen services with their order buttons and a remove each, the branch, the total time and the price: the first step's summary card and the phone's sheet draw this one content. */
  const summaryLines = draft.serviceIds.map((id) => {
    const service = servicesById.get(id);
    return {
      id,
      name: serviceName(id),
      minutes: service ? service.durationMinutes : null,
      price: service ? priceText(service) : '',
    };
  });
  const summaryContent = (heading?: { id: string; label: string }) => (
    <SummaryContent
      text={t.book}
      lines={summaryLines}
      branchName={branchName}
      durationText={<ChangeFlash value={totals.minutes}>{minutes(totals.minutes)}</ChangeFlash>}
      totalLine={<ChangeFlash value={totalLine}>{totalLine}</ChangeFlash>}
      totalNote={totalNote}
      onMove={(position, delta) => update((current) => moveService(current, position, delta))}
      onRemove={(id) => update((current) => toggleService(current, id))}
      onClear={() => setDraft({ ...emptyDraft(), branchId: draft.branchId })}
      heading={heading}
    />
  );

  /** The booking facts: the aside's card on the time step, the right half of the one confirm card on the last step. */
  const bookingInfoCard = (
    <section className="ls-bk-card ls-bk-summary" aria-labelledby="book-info-title">
      <h2 id="book-info-title" className="ls-bk-card-title">
        {step === 'when' ? t.book.bookingInfo : t.book.bookingDetails}
      </h2>
      <dl className="ls-bk-facts">
        {branchName ? (
          <div>
            <dt>{t.book.branchLabel}</dt>
            <dd>{branchName}</dd>
          </div>
        ) : null}
        {step === 'confirm' ? (
          <div>
            <dt>{t.book.guestLabel}</dt>
            <dd>
              {[...new Set(draft.recipientOf.slice(0, draft.serviceIds.length))]
                .map((key) => personLabel(key))
                .join(', ')}
            </dd>
          </div>
        ) : null}
        <div>
          <dt>{t.book.technician}</dt>
          <dd>
            {draft.serviceIds
              .map((_, position) => staffName(position))
              .filter((name, at, all) => all.indexOf(name) === at)
              .join(', ') || '—'}
          </dd>
        </div>
        <div>
          <dt>{t.book.dayLabel}</dt>
          <dd>{draft.date ? formatBusinessDate(draft.date, locale) : '—'}</dd>
        </div>
        <div>
          <dt>{t.book.timeLabel}</dt>
          <dd>{draft.startTime ? formatSlotTime(draft.startTime, locale) : '—'}</dd>
        </div>
      </dl>
      <p className="ls-bk-subtotal">
        <span>{t.book.subtotal}</span>
        <strong>
          <ChangeFlash value={totalLine}>{totalLine}</ChangeFlash>
          {totalNote ? <small>{totalNote}</small> : null}
        </strong>
      </p>
      <p className="ls-bk-muted">
        <ChangeFlash value={totals.minutes}>{minutes(totals.minutes)}</ChangeFlash>
      </p>
      {step === 'when' ? <div className="ls-bk-aside-nav">{stepButtons}</div> : null}
    </section>
  );

  return (
    <PublicMain className="ls-main-tall">
      <Band tone="page" className="ls-bk-wrap">
        <div className="ls-bk-solo">
          <div className="ls-bk-col">
            <div className="ls-bk-head">
              <div className="ls-bk-crumbs">
                <Breadcrumb
                  label={t.book.breadcrumb}
                  crumbs={[{ label: site.nav.home, href: `/${locale}` }, { label: site.nav.book }]}
                />
              </div>
              <div className="ls-bk-titlerow">
                <div className="ls-bk-titles">
                  <h1 ref={heading} tabIndex={-1} className="ls-bk-title">
                    {t.book.stepTitles[step]}
                  </h1>
                  <p className="ls-bk-lead">{t.book.stepLeads[step]}</p>
                </div>
                <Steps
                  label={t.book.stepsLabel}
                  current={step}
                  steps={STEPS.map((key) => ({
                    key,
                    label: t.book.steps[key],
                    shortLabel: t.book.stepsShort[key],
                  }))}
                />
              </div>
            </div>
            <div className="ls-bk-body">
              {sessionLost ? <Notice tone="warning">{t.errors.sessionLost}</Notice> : null}
              <div className="ls-bk-layout" data-step={step}>
                <div ref={slide} className="ls-bk-main">
                  {failure && failure.step === step ? (
                    <Notice tone="danger">{failure.text}</Notice>
                  ) : null}
                  {/* The guests step already says what is missing in its own notice below the fields. */}
                  {askedAt === step && missing !== null && step !== 'guests' ? (
                    <Notice tone="warning">{missing}</Notice>
                  ) : null}

                  {step === 'services' ? (
                    <div className="ls-bk-pickwrap">
                      <section
                        className="ls-bk-card ls-bk-picker"
                        aria-labelledby="book-services-title"
                      >
                        <div className="ls-bk-card-head">
                          <div>
                            <h2 id="book-services-title" className="ls-bk-card-title">
                              {t.book.pickServices}
                            </h2>
                            <p className="ls-bk-hint">{t.book.pickServicesHint}</p>
                          </div>
                          {branches.data && branches.data.branches.length > 1 ? (
                            <Field label={t.book.chooseBranch} className="ls-bk-branch">
                              {(control) => (
                                <PillSelect
                                  {...control}
                                  variant="field"
                                  label={t.book.chooseBranch}
                                  value={draft.branchId}
                                  options={[
                                    { value: '', label: t.book.chooseBranch },
                                    ...branches.data!.branches.map((entry) => ({
                                      value: entry.id,
                                      label: entry.name,
                                    })),
                                  ]}
                                  onChange={(branchId) => setDraft({ ...emptyDraft(), branchId })}
                                />
                              )}
                            </Field>
                          ) : branchName ? (
                            <p className="ls-bk-branch-name">
                              <Icon name="map-pin" aria-hidden="true" />
                              <span>
                                <span className="ls-bk-muted">{t.book.branchLabel}</span>{' '}
                                {branchName}
                              </span>
                            </p>
                          ) : !branches.error &&
                            !branch.error &&
                            (branches.loading ||
                              branch.loading ||
                              (branches.data?.branches.length === 1 && !branch.data)) ? (
                            // The branch's name takes this room once it is read (64 px on a phone: the heading, the sentence and everything under them dropped by it: CLS 0.2175 at 390 with a 900 ms server).
                            <p className="ls-bk-branch-name ls-bk-branch-hold" aria-hidden="true" />
                          ) : null}
                        </div>
                        {/* Above the list, so the list arriving after it never moves it. */}
                        <p className="ls-bk-hint">{t.book.priceNote}</p>
                        {branches.loading ? loading : null}
                        {loadError(branches.error, branches.retry)}
                        {branches.data && branches.data.branches.length === 0 ? (
                          <Notice tone="info">{t.book.noBranches}</Notice>
                        ) : null}
                        {draft.branchId && branch.loading ? loading : null}
                        {loadError(branch.error, branch.retry)}
                        {branch.data && branch.data.services.length === 0 ? (
                          <Notice tone="info">{t.book.noServices}</Notice>
                        ) : null}
                        {/* A group or a search changes which rows are shown: the rows that stay glide, new ones rise in (a layout move, nothing is cloned). */}
                        <FlipTracker
                          signature={flipSignature(
                            pick.visible.flatMap((group) =>
                              group.services.map((service) => service.id),
                            ),
                            `${pick.active}|${pick.searching ? 'search' : 'group'}`,
                          )}
                        />
                        {branch.data && branch.data.services.length > 0 ? (
                          <ServicePicker
                            text={t.book}
                            pick={pick}
                            query={serviceQuery}
                            searchKey={searchKey}
                            onSearch={setServiceQuery}
                            onTab={(key) => {
                              setCategoryFilter(key);
                              if (serviceQuery !== '') {
                                setServiceQuery('');
                                setSearchKey((value) => value + 1);
                              }
                            }}
                            selected={selectedIds}
                            onToggle={(id) => update((current) => toggleService(current, id))}
                            labelOf={serviceLabel}
                            priceOf={priceText}
                            extras={extras}
                          />
                        ) : null}
                      </section>
                      {/* Where the column has no room for the summary card beside the list: a bar at the list's foot that opens the same details in a sheet. */}
                      <SummaryBar
                        text={t.book}
                        count={totals.count}
                        countText={
                          totals.count === 0
                            ? t.book.summaryEmpty
                            : fill(t.book.selectedCount, { count: totals.count })
                        }
                        summary={
                          totals.count === 0 ? null : (
                            <>
                              {minutes(totals.minutes)} · {totalLine}
                            </>
                          )
                        }
                        open={sheetOpen}
                        onOpen={() => setSheetOpen(true)}
                      >
                        {stepButtons}
                      </SummaryBar>
                    </div>
                  ) : null}

                  {step === 'guests' ? (
                    <section className="ls-bk-card" aria-labelledby="book-guests-title">
                      <h2 id="book-guests-title" className="ls-bk-card-title">
                        {t.book.guestsPick}
                      </h2>
                      <h3 className="ls-bk-sub">{t.book.guestInfo}</h3>
                      <p className="ls-bk-info">
                        <Icon name="user" aria-hidden="true" />
                        <span>{t.book.selfNote}</span>
                      </p>
                      <button
                        type="button"
                        className="ls-bk-addguest"
                        disabled={draft.people.length >= 10}
                        onClick={() =>
                          update((current) => ({
                            ...current,
                            people: [
                              ...current.people,
                              {
                                key: `p${Date.now().toString(36)}`,
                                relation: 'FAMILY',
                                name: '',
                                phone: '',
                              },
                            ],
                          }))
                        }
                      >
                        <span className="ls-bk-addguest-icon" aria-hidden="true">
                          <Icon name="plus" />
                        </span>
                        <span>
                          <strong>{t.book.addGuestTitle}</strong>
                          <span>{t.book.addGuestText}</span>
                        </span>
                      </button>
                      <h3 className="ls-bk-sub">
                        {fill(t.book.guestList, { count: draft.people.length })}
                      </h3>
                      {/* A guest added or removed moves the rows below it: they glide (a layout move, nothing is cloned). */}
                      <FlipTracker
                        signature={flipSignature(
                          draft.people
                            .filter((person) => person.relation !== 'SELF')
                            .map((person) => person.key),
                        )}
                      />
                      <ul className="ls-bk-guests">
                        <li className="ls-bk-guest">
                          <span className="ls-bk-avatar" aria-hidden="true">
                            <Icon name="user" />
                          </span>
                          <span>
                            <strong>{t.book.self}</strong>{' '}
                            <span className="ls-bk-badge">{t.book.mainGuest}</span>
                            <span className="ls-bk-muted">{t.book.selfText}</span>
                          </span>
                        </li>
                        {draft.people
                          .filter((person) => person.relation !== 'SELF')
                          .map((person) => (
                            <li
                              key={person.key}
                              className="ls-bk-guest-edit"
                              data-flip-key={person.key}
                            >
                              <PersonEditor
                                person={person}
                                onChange={(next) =>
                                  update((current) => ({
                                    ...current,
                                    people: current.people.map((entry) =>
                                      entry.key === next.key ? next : entry,
                                    ),
                                  }))
                                }
                                onRemove={() => removePerson(person)}
                              />
                            </li>
                          ))}
                      </ul>
                      <h3 className="ls-bk-sub">{t.book.assignTitle}</h3>
                      <p className="ls-bk-hint">{t.book.assignHint}</p>
                      <ul className="ls-bk-assign">
                        {draft.serviceIds.map((id, position) => (
                          <li key={id}>
                            <Field label={serviceName(id)}>
                              {(control) => (
                                <PillSelect
                                  {...control}
                                  variant="field"
                                  label={serviceName(id)}
                                  value={draft.recipientOf[position] ?? SELF.key}
                                  options={draft.people.map((person) => ({
                                    value: person.key,
                                    label: personLabel(person.key),
                                  }))}
                                  onChange={(chosen) =>
                                    update((current) => ({
                                      ...current,
                                      recipientOf: current.recipientOf.map((key, at) =>
                                        at === position ? chosen : key,
                                      ),
                                    }))
                                  }
                                />
                              )}
                            </Field>
                          </li>
                        ))}
                      </ul>
                      {peopleProblem(draft) ? (
                        <Notice tone="warning">{t.book.recipientNameRequired}</Notice>
                      ) : null}
                    </section>
                  ) : null}

                  {step === 'when' ? (
                    <section className="ls-bk-card" aria-labelledby="book-tech-title">
                      <h2 id="book-tech-title" className="ls-bk-card-title">
                        1. {t.book.techTitle}
                      </h2>
                      <p className="ls-bk-hint">{t.book.techHint}</p>
                      {staff.loading ? (
                        <>
                          {/* The staff cards take their rows once they are read: each service holds a block of the same grid (three cards: "no preference" and two more) so the days and times under it do not drop by the grid's height (CLS 0.127 at 390, 0.027 at 1440 with a 700 ms server). */}
                          <span role="status" className="ls-visually-hidden">
                            {t.common.loading}
                          </span>
                          {draft.serviceIds.map((id) => (
                            <div key={id} className="ls-bk-tech" aria-hidden="true">
                              {draft.serviceIds.length > 1 ? (
                                <p className="ls-bk-tech-title">{serviceName(id)}</p>
                              ) : null}
                              <div className="ls-bk-tech-grid">
                                {[0, 1, 2].map((slot) => (
                                  <span key={slot} className="ls-bk-techcard" data-held="true">
                                    <span className="ls-bk-avatar" />
                                    <span className="ls-bk-techname">&nbsp;</span>
                                    {slot === 0 ? (
                                      <span className="ls-bk-muted">&nbsp;</span>
                                    ) : null}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))}
                        </>
                      ) : null}
                      {loadError(staff.error, staff.retry)}
                      {staff.data
                        ? draft.serviceIds.map((id, position) => {
                            const options = staff.data?.services[position]?.employees ?? [];
                            const chosenStaff = draft.staffOf[position] ?? 'ANY';
                            const pick = (value: string) =>
                              update((current) => ({
                                ...current,
                                startTime: '',
                                staffOf: current.staffOf.map((entry, at) =>
                                  at === position ? value : entry,
                                ),
                              }));
                            return (
                              <div
                                key={id}
                                className="ls-bk-tech"
                                role="radiogroup"
                                aria-labelledby={`staff-title-${position}`}
                              >
                                <p
                                  id={`staff-title-${position}`}
                                  className={
                                    draft.serviceIds.length > 1
                                      ? 'ls-bk-tech-title'
                                      : 'ls-visually-hidden'
                                  }
                                >
                                  {draft.serviceIds.length > 1 ? serviceName(id) : t.book.techTitle}
                                </p>
                                {options.length === 0 ? (
                                  <Notice tone="warning">{t.book.noQualified}</Notice>
                                ) : null}
                                <div className="ls-bk-tech-grid">
                                  <label
                                    className="ls-bk-techcard"
                                    data-picked={chosenStaff === 'ANY' ? 'true' : undefined}
                                  >
                                    <input
                                      type="radio"
                                      name={`staff-${position}`}
                                      value="ANY"
                                      checked={chosenStaff === 'ANY'}
                                      disabled={options.length === 0}
                                      onChange={() => pick('ANY')}
                                    />
                                    <span className="ls-bk-avatar" aria-hidden="true">
                                      <Icon name="users" />
                                    </span>
                                    <span className="ls-bk-techname">{t.book.noPreference}</span>
                                    <span className="ls-bk-muted">{t.book.noPreferenceText}</span>
                                  </label>
                                  {options.map((employee) => (
                                    <label
                                      key={employee.id}
                                      className="ls-bk-techcard"
                                      data-picked={chosenStaff === employee.id ? 'true' : undefined}
                                    >
                                      <input
                                        type="radio"
                                        name={`staff-${position}`}
                                        value={employee.id}
                                        checked={chosenStaff === employee.id}
                                        onChange={() => pick(employee.id)}
                                      />
                                      <span className="ls-bk-avatar" aria-hidden="true">
                                        {[...employee.displayName.trim()][0]?.toUpperCase() ?? ''}
                                      </span>
                                      <span className="ls-bk-techname">{employee.displayName}</span>
                                    </label>
                                  ))}
                                </div>
                              </div>
                            );
                          })
                        : null}
                      <div className="ls-bk-when">
                        <div>
                          <h2 className="ls-bk-card-title">2. {t.book.dayTitle}</h2>
                          <p className="ls-bk-hint">
                            {branch.data
                              ? fill(t.book.dateRange, {
                                  first: formatBusinessDate(branch.data.firstDate, locale),
                                  last: formatBusinessDate(branch.data.lastDate, locale),
                                })
                              : t.book.dayHint}
                          </p>
                          {branch.data ? (
                            <BookingCalendar
                              value={draft.date}
                              first={branch.data.firstDate}
                              last={branch.data.lastDate}
                              locale={locale}
                              label={t.book.dayTitle}
                              previousLabel={t.book.prevMonth}
                              nextLabel={t.book.nextMonth}
                              onChoose={(date) =>
                                update((current) => ({ ...current, date, startTime: '' }))
                              }
                            />
                          ) : null}
                        </div>
                        <div>
                          <h2 className="ls-bk-card-title">3. {t.book.timeTitle}</h2>
                          <p className="ls-bk-hint">
                            {draft.date ? t.book.times : t.book.pickDayFirst}
                          </p>
                          {draft.date ? (
                            <>
                              {times.loading ? (
                                <p className="ls-hint" role="status">
                                  {t.book.loadingTimes}
                                </p>
                              ) : null}
                              {loadError(times.error, times.retry)}
                              {times.data && times.data.starts.length === 0 ? (
                                <Notice tone="info">{t.book.noTimes}</Notice>
                              ) : null}
                              {times.data && times.data.starts.length > 0 ? (
                                <div
                                  role="radiogroup"
                                  aria-label={t.book.times}
                                  className="ls-bk-slots"
                                >
                                  {times.data.starts.map((start) => (
                                    <label
                                      key={start}
                                      className="ls-bk-slot"
                                      data-picked={draft.startTime === start ? 'true' : undefined}
                                    >
                                      <input
                                        type="radio"
                                        name="start"
                                        value={start}
                                        checked={draft.startTime === start}
                                        onChange={() =>
                                          update((current) => ({ ...current, startTime: start }))
                                        }
                                      />
                                      <span>{formatSlotTime(start, locale)}</span>
                                    </label>
                                  ))}
                                </div>
                              ) : null}
                            </>
                          ) : null}
                        </div>
                      </div>
                    </section>
                  ) : null}

                  {step === 'confirm' ? (
                    <>
                      <div className="ls-bk-confirm">
                        <section className="ls-bk-card" aria-labelledby="book-review-title">
                          <h2 id="book-review-title" className="ls-bk-card-title">
                            {t.book.confirmServices}
                          </h2>
                          <ul className="ls-bk-review">
                            {draft.serviceIds.map((id, position) => {
                              const service = servicesById.get(id);
                              return (
                                <li key={id}>
                                  <div>
                                    <p className="ls-bk-row-name">{serviceName(id)}</p>
                                    <p className="ls-bk-row-meta">
                                      {service ? (
                                        <>
                                          <Icon name="clock" size={16} aria-hidden="true" />
                                          <span>
                                            {fill(t.book.duration, {
                                              minutes: service.durationMinutes,
                                            })}
                                          </span>
                                          <span className="ls-bk-price">{priceText(service)}</span>
                                        </>
                                      ) : null}
                                    </p>
                                    <p className="ls-bk-muted">
                                      {t.book.for}:{' '}
                                      {personLabel(draft.recipientOf[position] ?? SELF.key)}
                                    </p>
                                    <p className="ls-bk-muted">
                                      {t.book.staff}: {staffName(position)}
                                    </p>
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        </section>
                        {bookingInfoCard}
                      </div>
                      <div className="ls-bk-note">
                        <Icon name="clipboard" aria-hidden="true" />
                        <div>
                          <h3>{t.book.noteTitle}</h3>
                          <p>{t.book.priceNote}</p>
                        </div>
                      </div>
                    </>
                  ) : null}

                  {/* From 1024 px the buttons are under the main card on the guests and confirm steps (the other two have them in the summary card); the first step has them in its summary card and its bar. */}
                  {step === 'services' ? null : (
                    <div
                      className="ls-bk-nav"
                      data-main={step === 'guests' || step === 'confirm' ? 'true' : undefined}
                    >
                      {stepButtons}
                    </div>
                  )}
                </div>

                {step === 'confirm' ? null : (
                  <aside
                    className="ls-bk-aside"
                    aria-label={t.book.summaryTitle}
                    data-loading={
                      step === 'services' &&
                      (branches.loading || (draft.branchId && branch.loading))
                        ? 'true'
                        : undefined
                    }
                  >
                    {step === 'services' ? (
                      <section
                        className="ls-bk-card ls-bk-summary ls-bk-sum"
                        aria-labelledby="book-selected-title"
                      >
                        {summaryContent({
                          id: 'book-selected-title',
                          label: fill(t.book.selectedServices, { count: totals.count }),
                        })}
                        <div className="ls-bk-aside-nav">{stepButtons}</div>
                      </section>
                    ) : null}

                    {step === 'guests' ? (
                      <section className="ls-bk-card" aria-labelledby="book-guest-summary-title">
                        <h2 id="book-guest-summary-title" className="ls-bk-card-title">
                          {t.book.guestSummaryTitle}
                        </h2>
                        <ul className="ls-bk-list">
                          {choosing.map((entry) => (
                            <li key={entry.id}>
                              <span>{entry.name}</span>
                              <span className="ls-bk-muted">
                                {fill(t.book.duration, { minutes: entry.minutes })}
                              </span>
                              <span className="ls-bk-price">{entry.price}</span>
                            </li>
                          ))}
                        </ul>
                        <p className="ls-bk-subtotal">
                          <span>{t.book.totalLabel}</span>
                          <strong>
                            <ChangeFlash value={totalLine}>{totalLine}</ChangeFlash>
                            {totalNote ? <small>{totalNote}</small> : null}
                          </strong>
                        </p>
                        <p className="ls-bk-muted">
                          {fill(t.book.usesCount, { services: totals.count, uses })}
                        </p>
                        <p className="ls-bk-info">
                          <Icon name="info" aria-hidden="true" />
                          <span>{t.book.guestTip}</span>
                        </p>
                      </section>
                    ) : null}

                    {step === 'when' ? bookingInfoCard : null}
                  </aside>
                )}
                {/* Below 1024 px the buttons are the last thing of the page (after the summary), as the phone PNGs draw them; the first step's are in its bar. */}
                {step === 'services' ? null : <div className="ls-bk-tail-nav">{stepButtons}</div>}
              </div>
            </div>
          </div>
        </div>
      </Band>
      {/* Outside the column (a fixed layer inside a contained box would be placed by the box): the phone's summary sheet. */}
      <SummarySheet
        open={sheetOpen && step === 'services'}
        onClose={() => setSheetOpen(false)}
        title={t.book.summaryCardTitle}
        closeLabel={t.common.close}
        footer={stepButtons}
      >
        {summaryContent()}
      </SummarySheet>
    </PublicMain>
  );
}

function PersonEditor({
  person,
  onChange,
  onRemove,
}: {
  person: Person;
  onChange: (person: Person) => void;
  onRemove: () => void;
}) {
  const { t } = useCustomer();
  // Each guest card and its remove button are named by the guest (two cards never read the same to a screen reader).
  const who = person.name.trim() || t.book.other;
  return (
    <section className="ls-bk-person" aria-label={who}>
      <div className="ls-bk-person-head">
        <h4>{t.book.other}</h4>
        <Button
          variant="neutral"
          onClick={onRemove}
          aria-label={fill(t.book.removeGuest, { name: who })}
        >
          {t.book.remove}
        </Button>
      </div>
      <div className="ls-member-form">
        <Field label={t.book.relation} required requiredLabel={t.common.required}>
          {(control) => (
            <PillSelect
              {...control}
              variant="field"
              label={t.book.relation}
              name="guest-relation"
              value={person.relation}
              options={OTHER_RELATIONS.map((relation) => ({
                value: relation,
                label: t.book.relations[relation],
              }))}
              onChange={(relation) =>
                onChange({ ...person, relation: relation as Person['relation'] })
              }
            />
          )}
        </Field>
        <Field label={t.book.recipientName} required requiredLabel={t.common.required}>
          {(control) => (
            <TextInput
              {...control}
              name="guest-name"
              maxLength={200}
              autoComplete="off"
              value={person.name}
              onChange={(event) => onChange({ ...person, name: event.target.value })}
            />
          )}
        </Field>
        <Field label={`${t.book.recipientPhone} (${t.common.optional})`}>
          {(control) => (
            <TextInput
              {...control}
              type="tel"
              inputMode="tel"
              name="guest-phone"
              maxLength={24}
              autoComplete="off"
              value={person.phone}
              onChange={(event) => onChange({ ...person, phone: event.target.value })}
            />
          )}
        </Field>
      </div>
    </section>
  );
}
