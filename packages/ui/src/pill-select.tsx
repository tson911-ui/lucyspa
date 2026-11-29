'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { cx } from './cx';
import { focusWhenReady } from './focus-ready';
import { Icon } from './icons';
import { Popover } from './popover';

export interface PillOption {
  value: string;
  label: string;
  /** How many results the option gives (a filter); drawn muted before the check. */
  count?: number | undefined;
  /** A sub-choice of the option above it (a sub-category): drawn one step in, still one radio of the same group. */
  indent?: boolean | undefined;
  disabled?: boolean | undefined;
}

/**
 * The customer site's choose-one control (Owner, 2026-10-24: the approved filter demo, for the whole customer interface). A trigger that names the control (a pill for a
 * filter or a sort, a field-shaped box inside a form) opens a white panel of real radio buttons; the chosen row is tinted, ticked and its radio is on, so the choice is never
 * told by colour alone. Built on the Popover (placed below the trigger, a bottom sheet on a phone, closes on Escape and on a press outside, never pushes the page below it)
 * and on native radios, so the keyboard (arrows inside the group, Tab to the end, Escape) and a screen reader work without a role the control does not have: the trigger is a
 * disclosure button (`aria-expanded`, `aria-controls`), the panel a dialog named after the control, the options a radio group. It is NOT a menu and NOT a listbox.
 *
 * `variant="filter"`: the panel stays open while the visitor compares ("Xong" closes it, "Đặt lại" returns to `noneValue`); the trigger shows the control's name until
 * something is chosen, then the chosen option (`showChosen`: a sort always shows its option). `variant="field"`: a form value; choosing closes the panel at once and the focus
 * goes back to the trigger. The chosen value is shown at once (a filter that goes to a new address does not wait for it) and is replaced by `value` when that changes, so a quick
 * second choice never shows the first one's result. `name` writes a hidden input so a form still carries the value.
 */
export function PillSelect({
  label,
  value,
  options,
  onChange,
  variant = 'filter',
  noneValue,
  showChosen = false,
  closeOnChoose,
  placeholder,
  resetLabel,
  doneLabel,
  disabled = false,
  invalid = false,
  id,
  name,
  required,
  'aria-describedby': describedBy,
  'aria-invalid': ariaInvalid,
  className,
  align = 'start',
}: {
  /** The control's name: the trigger's text while nothing is chosen, the panel's name and the first part of the trigger's accessible name. */
  label: string;
  value: string;
  options: readonly PillOption[];
  onChange: (value: string) => void;
  variant?: 'filter' | 'field' | undefined;
  /** The value that means "nothing chosen" (a filter's default). Drives the tint of the trigger and the reset. */
  noneValue?: string | undefined;
  /** Show the chosen option on the trigger even at `noneValue` (a sort). */
  showChosen?: boolean | undefined;
  /** Close the panel at once when a row is chosen (a field's default; a filter keeps it open for "Xong" unless this is set, as a page-size picker does). */
  closeOnChoose?: boolean | undefined;
  /** A field with no value yet shows this on the trigger. */
  placeholder?: string | undefined;
  /** The panel's reset button (a filter that has a `noneValue`); drawn only while something is chosen. */
  resetLabel?: string | undefined;
  /** The panel's closing button (a filter). */
  doneLabel?: string | undefined;
  disabled?: boolean | undefined;
  invalid?: boolean | undefined;
  id?: string | undefined;
  name?: string | undefined;
  required?: boolean | undefined;
  'aria-describedby'?: string | undefined;
  'aria-invalid'?: true | undefined;
  className?: string | undefined;
  align?: 'start' | 'end' | undefined;
}) {
  const [open, setOpen] = useState(false);
  // What the visitor chose last, shown until the parent's `value` says otherwise (derived while rendering, so there is no frame with the old choice).
  const [shown, setShown] = useState(value);
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    setShown(value);
  }
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  // A press on words inside the panel moves the focus to the nearest focusable ancestor (the page's `main`), outside the control: that blur is the press's, not a Tab out, so it must not close
  // the panel before the click lands (found in the browser: a tap on a row's words closed the panel with nothing chosen).
  const pressRef = useRef(false);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const group = useId();
  const panelId = useId();
  const chosen = options.find((option) => option.value === shown);
  const none = noneValue !== undefined && shown === noneValue;
  // The trigger shows the choice when there is one to show (a filter at its none value shows its own name, unless it is a sort); a field with no choice shows its placeholder.
  const showsChosen = Boolean(chosen) && (variant === 'field' || showChosen || !none);
  const text = showsChosen ? chosen!.label : variant === 'field' ? (placeholder ?? label) : label;
  // The name keeps the control's name, then the choice, so a reader hears "Thương hiệu: Lucy" and the visible words are part of the name (WCAG 2.5.3).
  const accessibleName = showsChosen ? `${label}: ${chosen!.label}` : label;

  // The panel opens on the chosen row (or the first), so the arrow keys start where the visitor is.
  // A panel that is still hidden (its first placement is one frame old) cannot take the focus: under reduced motion the first attempt came while it was hidden and the focus stayed on the trigger for good
  // (found by tracing the focus per frame). The attempt is repeated for a few frames until the focus is inside.
  useEffect(() => {
    if (!open) return;
    return focusWhenReady(
      () =>
        panelRef.current?.querySelector<HTMLElement>('input:checked:not(:disabled)') ??
        panelRef.current?.querySelector<HTMLElement>('input:not(:disabled)'),
      () => panelRef.current,
    );
  }, [open]);

  function choose(next: string) {
    setShown(next);
    onChange(next);
    if (closeOnChoose ?? variant === 'field') {
      setOpen(false);
      buttonRef.current?.focus();
    }
  }

  function close(restore: boolean) {
    setOpen(false);
    if (restore) buttonRef.current?.focus();
  }

  const reset =
    variant === 'filter' && noneValue !== undefined && resetLabel && !none
      ? { value: noneValue, label: resetLabel }
      : null;
  const columns = options.length >= 8 ? 'two' : 'one';

  return (
    <span
      ref={wrapRef}
      className={cx('ls-ps', `ls-ps-${variant}`, className)}
      data-open={open ? 'true' : 'false'}
      onPointerDownCapture={() => {
        pressRef.current = true;
        window.addEventListener(
          'pointerup',
          () => {
            pressRef.current = false;
          },
          { once: true },
        );
      }}
      onBlur={(event) => {
        // Tabbing out of the trigger and its panel closes the panel (a press outside closes it too: the Popover); focus moving between the two, or by a press inside, does not.
        const next = event.relatedTarget as Node | null;
        if (open && !pressRef.current && next && !wrapRef.current?.contains(next)) setOpen(false);
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        id={id}
        className="ls-ps-trigger"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={accessibleName}
        aria-describedby={describedBy}
        aria-invalid={invalid || ariaInvalid || undefined}
        aria-required={required || undefined}
        data-selected={
          chosen && noneValue !== undefined && !none && variant === 'filter' ? 'true' : undefined
        }
        data-empty={variant === 'field' && (!chosen || chosen.value === '') ? 'true' : undefined}
        disabled={disabled}
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' && !open) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <span className="ls-ps-value">{text}</span>
        <Icon name="chevron-down" size={16} aria-hidden="true" />
      </button>
      {name ? <input type="hidden" name={name} value={shown} /> : null}
      <Popover
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={buttonRef}
        align={align}
        role="dialog"
        id={panelId}
        label={label}
        className={cx('ls-ps-panel', `ls-ps-panel-${variant}`)}
        ref={panelRef}
      >
        {variant === 'filter' ? (
          <div className="ls-ps-heading">
            <span>{label}</span>
            {reset ? (
              <button type="button" className="ls-ps-reset" onClick={() => choose(reset.value)}>
                {reset.label}
              </button>
            ) : null}
          </div>
        ) : null}
        <div className="ls-ps-options" role="radiogroup" aria-label={label} data-columns={columns}>
          {options.map((option) => (
            <label
              key={option.value}
              className={cx('ls-ps-option', option.indent && 'ls-ps-option-child')}
            >
              <input
                type="radio"
                name={group}
                value={option.value}
                checked={shown === option.value}
                disabled={option.disabled}
                onChange={() => choose(option.value)}
                // A radio that is already on fires no change, so a press on the row in use would leave the panel open (a select closes on it): close it here.
                onClick={() => {
                  if (shown === option.value && (closeOnChoose ?? variant === 'field')) close(true);
                }}
              />
              <span className="ls-ps-text">{option.label}</span>
              {option.count !== undefined ? (
                <span className="ls-ps-count">{option.count}</span>
              ) : null}
              <Icon name="check" size={16} className="ls-ps-check" aria-hidden="true" />
            </label>
          ))}
        </div>
        {variant === 'filter' && doneLabel ? (
          <div className="ls-ps-foot">
            <button type="button" className="ls-ps-done" onClick={() => close(true)}>
              {doneLabel}
            </button>
          </div>
        ) : null}
      </Popover>
    </span>
  );
}

/**
 * The choices a visitor has applied, one removable chip each, and one button that clears them all (the demo's row under the filters). Drawn by the screen only
 * where no control of its own already does it (a desktop's sidebar has its own reset), and only while something is applied.
 */
export function PillChips({
  label,
  chips,
  clearLabel,
  onClear,
}: {
  /** The group's accessible name, e.g. "Bộ lọc đang chọn". */
  label: string;
  chips: readonly { key: string; text: string; removeLabel: string; onRemove: () => void }[];
  clearLabel: string;
  onClear: () => void;
}) {
  if (chips.length === 0) return null;
  return (
    <div className="ls-ps-chips" role="group" aria-label={label}>
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          className="ls-ps-chip"
          aria-label={chip.removeLabel}
          onClick={chip.onRemove}
        >
          <span>{chip.text}</span>
          <Icon name="close" size={14} aria-hidden="true" />
        </button>
      ))}
      <button type="button" className="ls-ps-clear" onClick={onClear}>
        {clearLabel}
      </button>
    </div>
  );
}
