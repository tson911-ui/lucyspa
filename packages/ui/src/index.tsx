// Single wordmark used by every header (customer, POS, admin) and the auth card: the same face, weight and tracking everywhere (DESIGN.md
// D2). Size is one step of the type scale: the heading step in the bars (21 px; 17 px in the compact staff bar through
// `--ls-wordmark-size`), the title step on the auth card. Colour comes from the surrounding link (`--ls-wordmark`).
export function BrandWordmark({
  size = 'md',
}: {
  size?: 'md' | 'display';
  /** Kept for callers; the wordmark has one face (Be Vietnam Pro) since the DESIGN.md redesign. */
  serif?: boolean;
}) {
  return (
    <span
      className="ls-wordmark"
      // The brand name is never machine-translated (WIG locale).
      translate="no"
      style={{
        fontFamily: 'var(--ls-font-sans)',
        fontSize:
          size === 'display'
            ? 'var(--ls-wordmark-display, var(--ls-type-title))'
            : 'var(--ls-wordmark-size, var(--ls-type-heading))',
        fontWeight: 600,
        letterSpacing: '0.18em',
        textTransform: 'uppercase',
        whiteSpace: 'nowrap',
        // Centered use: a tight line box, and a leading space equal to the trailing letter-spacing so the
        // letters (not the letters plus a gap) sit on the center line.
        ...(size === 'display' ? { lineHeight: 1.2, paddingInlineStart: '0.18em' } : {}),
      }}
    >
      Lucy Spa
    </span>
  );
}

export { Icon, iconNames } from './icons';
export type { IconName, IconProps } from './icons';
export { RouteFade } from './route-fade';
export { RouteEnter } from './route-enter';
export { useSlidingPill } from './sliding-pill';
// Public site and member-area frame (Part 2): header, menu, tab bar, footer, bands, price list, steps, choice card, reveal.
export { ContactPage, InfoPage, type InfoSection } from './info-page';
export { InfoTable } from './info-table';
export { CountUp } from './count-up';
export { useStepSlide } from './step-slide';
export { Band, PublicMain, PublicPage, SiteFooter, Steps } from './site';
export { MENU_WIDE_QUERY, MobileMenu } from './mobile-menu';
export { SiteNav, SiteSubNav } from './site-nav';
export type {
  FooterBlockItem,
  FooterColumn,
  SiteLinkComponent,
  SiteNavItem,
  StepItem,
} from './site';
export { BrandIcon } from './brand-icons';
export { ContactFab, type ContactFabChat, type ContactFabItem } from './contact-fab';
export type { BrandIconName } from './brand-icons';
export {
  FooterLinkList,
  FooterPicture,
  FooterText,
  SocialLinks,
  StoreBadges,
} from './footer-blocks';
export type { SocialLinkItem, StoreBadgeItem } from './footer-blocks';
export { SiteHeader } from './site-header';
export { LargeTextFlag } from './header-fit';
export {
  STUCK_OFF_PX,
  STUCK_ON_PX,
  SURFACE_OFF_PX,
  SURFACE_ON_PX,
  surfaceNext,
} from './header-surface-core';
export { ChoiceCard } from './choice-card';
export { Reveal } from './reveal';
export { MotionGate } from './motion-gate';
export { useMotion } from './motion';
export type { MotionControls, MotionKit } from './motion';
export { STAFF_MOTION_CAP_MS, parseCssDurationMs } from './motion-core';
export type { MotionState, MotionToken } from './motion-core';
export {
  currentScroller,
  findScroller,
  onPageScroll,
  scrollPosition,
  SCROLLER_SELECTOR,
} from './scroller';
export {
  LOW_MEMORY_GB,
  MAX_STAGGER_INDEX,
  MOTION_PREPAINT_SCRIPT,
  motionAllowed,
  prefetchAllowed,
  readMotionEnvironment,
  staggerIndex,
  startsVisible,
} from './reveal-core';
export type { MotionEnvironment } from './reveal-core';

// Core components (Step 3). Text always comes from props; styles are in `components.css`.
export { Button, IconButton } from './button';
export { ButtonLink, VisuallyHidden } from './button-link';
export { buttonClass } from './button-class';
export type { ButtonProps, IconButtonProps } from './button';
export type { ButtonLinkComponent, ButtonLinkProps } from './button-link';
export type { ButtonSize, ButtonVariant } from './button-class';
export { ActionBar, RowActions } from './actions';
export { Menu, arrangeMenu } from './menu';
export type { MenuDivider, MenuEntry, MenuItem, MenuLinkComponent } from './menu';
export { Popover, placePanel } from './popover';
export { focusWhenReady } from './focus-ready';
export { nextEnabledIndex, orderActions, trapTarget, typeaheadIndex } from './menu-core';
export {
  Badge,
  EmptyState,
  ErrorState,
  LoadingState,
  Notice,
  ProgressBar,
  Skeleton,
  Spinner,
  Tooltip,
} from './feedback';
export type { BadgeTone, Tone } from './feedback';
export { ToastProvider, useOptionalToast, useToast } from './toast';
export type { ToastInput } from './toast';
export {
  ACTION_TOAST_DURATION_MS,
  MAX_TOASTS,
  TOAST_DURATION_MS,
  addToast,
  removeToast,
} from './toast-core';
export type { ToastData, ToastTone } from './toast-core';
export {
  Checkbox,
  Combobox,
  DateInput,
  DateTextInput,
  DateTimeInput,
  Field,
  FormActions,
  FormSection,
  MoneyInput,
  NumberInput,
  InputIcon,
  OtpInput,
  PasswordInput,
  RadioGroup,
  SearchInput,
  Select,
  SelectIconScope,
  Switch,
  TextInput,
  Textarea,
  TimeInput,
  focusFirstInvalid,
  useUnsavedChangesGuard,
} from './form';
export type { ControlProps, RadioOption, SelectOption } from './form';
export { CheckField, Disclosure, FormGrid } from './form-frame';
export { FormDialog, FormDrawer } from './form-overlay';
export type { FormOverlayLabels } from './form-overlay';
export {
  createDebouncer,
  describedBy,
  digitsOnly,
  filterOptions,
  formatMoney,
  normalizeSearch,
  parseMoney,
} from './form-core';
export type { ComboOption } from './form-core';
export { Dialog, Drawer, PromoDialog } from './overlay';
export type { DialogSize } from './overlay';
export { PromoCard, PromoPreview } from './promo';
export type { PromoContent, PromoImage, PromoLink } from './promo';
export { Slider } from './slider';
export type { SliderLabels, SliderSlide } from './slider';
// The once-only reveal of a marketing block (MOTION_SPEC.md 2). The two autoplay home carousels (`FadeCarousel`) were retired with the approved v2 home (DESIGN.md 18.0.4, D2).
export { RevealOnce } from './reveal-once';
// A group of blocks that comes into view together, once, with a light stagger (motion system, 2026-10-26).
export { RevealGroup } from './reveal-group';
export { FlipTracker } from './flip-group';
export { flipSignature } from './flip-core';
export { useExitHold } from './exit-hold';
// Seasonal decoration kit (S2, docs/UXUI_REDESIGN_DESIGN.md 20.2): ornaments, banner frame, greeting strip, particles.
export { SeasonOrnament } from './season-ornaments';
export { GreetingStrip, SeasonFrame } from './season-frame';
export { SeasonPresetPicker, SeasonPreview } from './season-preview';
export { SeasonSlotRow, SeasonSlotThumb } from './season-slot-row';
export { SEASON_PREVIEW_WIDTH, SeasonLivePreview, previewScale } from './season-live-preview';
export type { SeasonLivePreviewLabels, SeasonPreviewDevice } from './season-live-preview';
export type { SeasonPresetChoice, SeasonPreviewLabels } from './season-preview';
export { SeasonFxToggle, SeasonParticles, useSeasonFx } from './season-particles';
// Site-wide season art (Step S6, docs/UXUI_REDESIGN_S6_PLAN.md): slots around the customer pages and their particles.
export {
  SEASON_ART_KITS,
  SeasonDivider,
  SeasonFooterScene,
  SeasonHeaderRow,
  SeasonLogoAccent,
  SeasonStrip,
  SeasonTintImage,
  hasZodiacArt,
  isSeasonArtKit,
  safeImageUrl,
} from './season-scene';
export type { SeasonArtKit, SeasonSlotImages } from './season-scene';
export { SeasonFxSwitch, SeasonSiteParticles } from './season-site-fx';
export type { ParticleDensity } from './season-fx-core';
export {
  FX_COOKIE,
  PARTICLES_DESKTOP,
  PARTICLES_PHONE,
  parseFxCookie,
  particleCount,
  particleLayout,
  serializeFxCookie,
} from './season-fx-core';
export type { ParticleSpec } from './season-fx-core';
export {
  SLIDER_AUTOPLAY_MS,
  SLIDER_IMAGE_HINT,
  SWIPE_MIN_PX,
  isAutoplaying,
  stepIndex,
  swipeDelta,
} from './slider-core';
export { ScheduleStrip, scheduleLayout } from './schedule-strip';
export type { ScheduleItem, ScheduleLayout, ScheduleTone } from './schedule-strip';
export { ConfirmDialog } from './confirm-dialog';
export type { ConfirmError, ConfirmFact } from './confirm-dialog';
export { createConfirmController, typingMatches } from './confirm-core';
export { FallbackImage, useImageFailure } from './image-fallback';
export { ImageFrame } from './image-frame';
export type { ImageFrameRatio } from './image-frame';
export {
  ListRow,
  MediaGrid,
  MediaPreview,
  MediaRow,
  MediaThumb,
  MediaTile,
  PictureReview,
} from './media-grid';
export { IconPicker } from './icon-picker';
export type { IconPickerOption } from './icon-picker';
export { FileDropzone, ImageUploader } from './image-uploader';
export type { ImageUploaderLabels } from './image-uploader';
export {
  DEFAULT_IMAGE_TYPES,
  formatBytes,
  precheckDimensions,
  precheckFile,
  uploaderReducer,
} from './image-core';
export type { UploadedImage } from './image-core';
export { cx } from './cx';

// Data components (Step 4): table, pagination, list toolbar, description list, tabs, URL state.
export { DataTable, MAX_UNPAGED_ROWS } from './data-table';
export type {
  DataTableColumn,
  DataTablePaging,
  DataTablePagingOff,
  DataTableSortLabels,
} from './data-table';
export { MultiValue } from './multi-value';
export { PillChips, PillSelect } from './pill-select';
export type { PillOption } from './pill-select';
export { FacetedFilter } from './faceted-filter';
export type { FacetOption } from './faceted-filter';
export { CursorPagination, Pagination } from './pagination';
export type { CursorPaginationLabels, PaginationLabels } from './pagination';
export { FilterChips, ListToolbar } from './list-toolbar';
export { SelectionBar } from './selection-bar';
export type { FilterChip, ListToolbarLabels } from './list-toolbar';
export { DescriptionList } from './description-list';
export type { DescriptionItem } from './description-list';
export { Tabs } from './tabs';
export { Accordion } from './accordion';
export type { AccordionItem } from './accordion';
export type { TabItem } from './tabs';
export { useUrlState } from './use-url-state';
export type { UrlStateChange, UrlStateOptions } from './use-url-state';
export { PHONE_QUERY, useMediaQuery } from './use-media-query';
export { applyUrlPatch, parseUrlState, serializeUrlState } from './url-state-core';
export type { UrlState, UrlValue } from './url-state-core';
export {
  DEFAULT_PAGE_SIZE,
  PAGE_SIZES,
  ariaSort,
  clampPage,
  compareValues,
  fillTemplate,
  nextSort,
  nextTabIndex,
  pageAfterSizeChange,
  pageItems,
  pageRange,
  pageSizeChoices,
  pagerState,
  sliceRows,
  sortRows,
  totalPages,
} from './paging-core';
export type { PageItem, SortDirection, SortState, SortValue } from './paging-core';

// App shell and auth layout (Step 5): shell, sidebar, user menu, breadcrumbs, split auth page (the appearance follows the device: no theme toggle).
export { AppShell, Breadcrumbs, ShellPreferencesProvider, SidebarNav, UserMenu } from './app-shell';
export type { AppShellLabels, Crumb, ShellLink, ShellLinkProps } from './app-shell';
export { AuthLayout, BotanicalPattern } from './auth-layout';
export { SegmentedControl, segmentedTarget } from './segmented';
export type { SegmentedOption } from './segmented';
export {
  NAV_GROUPS_COOKIE,
  SIDEBAR_COLLAPSED_KEY,
  SIDEBAR_COOKIE,
  SIDEBAR_GROUPS_KEY,
  TABLET_QUERY,
  arrangeNav,
  currentGroupId,
  initials,
  isPathActive,
  parseNavGroupCookie,
  parseSidebarCookie,
  readNavGroupState,
  readSidebarCollapsed,
  writeNavGroupState,
  writeSidebarCollapsed,
} from './shell-core';
export type { ArrangedNavGroup, ShellNavGroup, ShellNavItem } from './shell-core';

// Card and Stat (Step 7): surface container and label + value + change.
export { Card, CardHeader } from './card';

// Page frame (Step 7.5b): page container, page header and the layout primitives that own every gap.
export { ListSection, Page, PageHeader } from './page';
export { Cluster, Grid, Stack } from './layout';
export type { ClusterGap, GridMin, StackGap } from './layout';
export { DeltaLine, Stat } from './stat';
export type { StatLabels } from './stat';

// Sortable primitives and chart kit (Step 6): drag-and-drop lists/grids, charts, KPI card, date range.
export { SortableGrid, SortableList, preloadSortable } from './sortable';
export type { SortableItemState, SortableLabels, SortableProps } from './sortable';
export { SORT_EASING, SORT_TRANSITION_MS, moveBy, reorder } from './sortable-core';
export { BarChart, DonutChart, LineChart, Sparkline } from './charts';
export type {
  BarChartProps,
  ChartLabels,
  DonutChartProps,
  DonutLabels,
  LineChartProps,
} from './charts';
export {
  ChartFrame,
  ChartLegend,
  ChartTable,
  ChartTooltip,
  ComparisonToggle,
  useElementWidth,
} from './chart-parts';
export type {
  ChartFrameLabels,
  ChartTableModel,
  ComparisonToggleLabels,
  LegendItem,
  TooltipRow,
} from './chart-parts';
export { KpiCard } from './kpi-card';
export type { KpiCardLabels } from './kpi-card';
export { DateRangePicker } from './date-range-picker';
export type { DateRangePickerLabels } from './date-range-picker';
export {
  DEFAULT_MAX_RANGE_DAYS,
  PRESET_IDS,
  addDays,
  addMonths,
  addYears,
  comparisonRange,
  diffDays,
  formatDay,
  formatRange,
  isIsoDate,
  matchPreset,
  monthGrid,
  presetRange,
  rangeDays,
} from './date-range-core';
export type { CalendarDay, ComparisonMode, DateRange, PresetId } from './date-range-core';
export {
  MAX_POINTS,
  MAX_SERIES,
  deltaDirection,
  deltaPercent,
  deltaText,
  formatDelta,
  formatTick,
  formatValue,
  formatX,
  prepareChart,
  prepareSlices,
  slotColor,
} from './chart-core';
export type {
  ChartLocale,
  ChartPoint,
  Comparison,
  DeltaDirection,
  DeltaWords,
  DonutSlice,
  Format,
  Series,
  SlotIndex,
  ValueFormat,
} from './chart-core';
