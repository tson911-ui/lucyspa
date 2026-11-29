'use client';

import type { WebsiteAccountPerk } from '@lucy-spa/contracts';
import {
  ConfirmDialog,
  Field,
  FormDialog,
  FormGrid,
  FormSection,
  RowActions,
  ListRow,
  SortableList,
  Stack,
  Switch,
  Textarea,
  TextInput,
} from '@lucy-spa/ui';
import { useState } from 'react';
import { fill } from '../../../i18n/workforce';
import { confirmError, formOverlayLabels } from '../../../lib/workforce/form-labels';
import { opensInput } from '../../../lib/workforce/opens-input';
import {
  inOrder,
  newPerk,
  perkProblems,
  PERKS_LIMITS,
  type ShopInfoForm,
} from '../../../lib/workforce/shop-info';
import { Badge, Button, Notice } from '../ui';
import { useWorkforce } from '../session';
import { focusInvalidSoon } from './products-links';

/**
 * The account section the customer site draws as an accordion ("Tiện ích tài khoản Lucy Spa"), managed here with the shop profile (Owner, 2026-10-31; the one admin addition of that order): one title and a sortable list of rows (drawn on the home page only since 2026-11-01: there is no place to choose, and the
 * cosmetics list's questions are the second editor below), each with a title and a text in Vietnamese AND English side by side. It is the facts / why-cards pattern (sortable list, a row menu, one dialog to add or edit, a confirmation to delete, one versioned
 * save of the whole profile). Nothing falls back silently: a row missing a language is flagged in the list, the summary says how many rows each language will show, and the website itself never shows one language's words in the other.
 */
export type PerksSection = 'accountPerks' | 'cosmeticsFaq';

export type PerkEditor =
  | { kind: 'edit'; id: string | null; section: PerksSection }
  | { kind: 'remove'; id: string; section: PerksSection }
  | null;

type Patch = (patch: Partial<ShopInfoForm>) => void;
type ShopInfoText = ReturnType<typeof useWorkforce>['t']['shopInfo'];

/** The words of a section: the account section's own, or the cosmetics questions' (their keys override the same names; the row's title is a question and its text an answer). */
function labelsOf(text: ShopInfoText, section: PerksSection): ShopInfoText {
  return section === 'cosmeticsFaq'
    ? {
        ...text,
        ...text.faq,
        removeConfirm: { ...text.removeConfirm, perksTitle: text.faq.removeTitle },
      }
    : text;
}

/** The rows a visitor of a language would see: visible and complete in that language. */
function shownIn(form: ShopInfoForm, section: PerksSection, language: 'Vi' | 'En'): number {
  const perks = form[section];
  if (!perks.visible || perks[`title${language}`].trim() === '') return 0;
  return perks.items.filter(
    (item) =>
      item.visible &&
      item[`title${language}`].trim() !== '' &&
      item[`body${language}`].trim() !== '',
  ).length;
}

export function PerksEditor({
  form,
  section = 'accountPerks',
  onChange,
  onEdit,
  problem,
}: {
  form: ShopInfoForm;
  /** The account section (the home page's) or the cosmetics list's questions (the same rows with their own words). */
  section?: PerksSection;
  onChange: Patch;
  onEdit: (editor: PerkEditor) => void;
  problem?: string | undefined;
}) {
  const { t, locale } = useWorkforce();
  const text = labelsOf(t.shopInfo, section);
  const perks = form[section];
  const patch = (next: Partial<ShopInfoForm['accountPerks']>) =>
    onChange({ [section]: { ...perks, ...next } } as Partial<ShopInfoForm>);
  const titleOf = (item: WebsiteAccountPerk) =>
    (locale === 'vi' ? item.titleVi : item.titleEn) ||
    (locale === 'vi' ? item.titleEn : item.titleVi);
  const vi = shownIn(form, section, 'Vi');
  const en = shownIn(form, section, 'En');
  return (
    <FormSection title={text.perksSection} description={text.perksHint}>
      <Stack gap="block">
        <Switch
          checked={perks.visible}
          onCheckedChange={(checked) => patch({ visible: checked })}
          label={text.perksShow}
        />
        <FormGrid cols={2}>
          <Field label={text.perksTitleVi} hint={text.perksTitleHint}>
            {(control) => (
              <TextInput
                {...control}
                name={section === 'cosmeticsFaq' ? 'faq-block-title-vi' : 'perks-title-vi'}
                autoComplete="off"
                value={perks.titleVi}
                onChange={(event) => patch({ titleVi: event.target.value })}
              />
            )}
          </Field>
          <Field label={text.perksTitleEn}>
            {(control) => (
              <TextInput
                {...control}
                name={section === 'cosmeticsFaq' ? 'faq-block-title-en' : 'perks-title-en'}
                autoComplete="off"
                value={perks.titleEn}
                onChange={(event) => patch({ titleEn: event.target.value })}
              />
            )}
          </Field>
        </FormGrid>
        {perks.items.length === 0 ? (
          <p className="ls-hint">{text.perksEmpty}</p>
        ) : (
          <SortableList<WebsiteAccountPerk>
            items={perks.items}
            getId={(item) => item.id}
            getLabel={titleOf}
            labels={text.sortable}
            variant="bare"
            ariaLabel={text.perksListLabel}
            onReorder={(ids) => patch({ items: inOrder(perks.items, ids, (item) => item.id) })}
            renderItem={(item) => {
              const missing = perkProblems(item);
              const langs = [
                ...(missing.some((key) => key.endsWith('Vi')) ? [text.perksLangVi] : []),
                ...(missing.some((key) => key.endsWith('En')) ? [text.perksLangEn] : []),
              ];
              return (
                <ListRow
                  title={titleOf(item) || '—'}
                  meta={locale === 'vi' ? item.bodyVi : item.bodyEn}
                  badge={
                    !item.visible ? (
                      <Badge tone="neutral">{text.perksHidden}</Badge>
                    ) : langs.length > 0 ? (
                      <Badge tone="warning">
                        {fill(text.perksStatusMissing, { langs: langs.join(', ') })}
                      </Badge>
                    ) : (
                      <Badge tone="success">{text.perksStatusBoth}</Badge>
                    )
                  }
                  actions={
                    <RowActions
                      menuLabel={fill(text.perksActionsFor, { name: titleOf(item) })}
                      items={[
                        {
                          id: 'edit',
                          label: opensInput(text.perksEdit),
                          icon: 'edit',
                          onSelect: () => onEdit({ kind: 'edit', id: item.id, section }),
                        },
                        {
                          id: 'delete',
                          label: text.perksDelete,
                          icon: 'trash',
                          tone: 'danger',
                          onSelect: () => onEdit({ kind: 'remove', id: item.id, section }),
                        },
                      ]}
                    />
                  }
                />
              );
            }}
          />
        )}
        {problem ? <Notice tone="error">{problem}</Notice> : null}
        {/* What the visitors of each language will see, said plainly (no silent fallback). */}
        <p className="ls-hint" role="status">
          {!perks.visible
            ? text.perksSummaryOff
            : fill(text.perksSummary, { vi: String(vi), en: String(en) })}
        </p>
        {perks.visible && vi === 0 ? (
          <Notice tone="warning">{fill(text.perksSummaryNone, { lang: text.perksLangVi })}</Notice>
        ) : null}
        {perks.visible && en === 0 ? (
          <Notice tone="warning">{fill(text.perksSummaryNone, { lang: text.perksLangEn })}</Notice>
        ) : null}
        <div>
          <Button
            variant="secondary"
            disabled={perks.items.length >= PERKS_LIMITS.items}
            onClick={() => onEdit({ kind: 'edit', id: null, section })}
          >
            {opensInput(text.perksAdd)}
          </Button>
        </div>
      </Stack>
    </FormSection>
  );
}

export function PerksDialogs({
  editor,
  form,
  onChange,
  onClose,
}: {
  editor: PerkEditor;
  form: ShopInfoForm;
  onChange: Patch;
  onClose: () => void;
}) {
  const section = editor?.section ?? 'accountPerks';
  const perks = form[section];
  if (editor?.kind === 'remove') {
    const item = perks.items.find((entry) => entry.id === editor.id);
    if (!item) return null;
    return (
      <PerkRemoveDialog
        section={section}
        name={item.titleVi || item.titleEn}
        onCancel={onClose}
        onConfirm={() => {
          onChange({
            [section]: { ...perks, items: perks.items.filter((entry) => entry.id !== editor.id) },
          } as Partial<ShopInfoForm>);
          onClose();
        }}
      />
    );
  }
  if (editor?.kind === 'edit') {
    const item =
      editor.id === null ? null : (perks.items.find((entry) => entry.id === editor.id) ?? null);
    if (editor.id !== null && !item) return null;
    return (
      <PerkDialog
        key={`${section}-${editor.id ?? 'new'}`}
        section={section}
        item={item}
        onClose={onClose}
        onSave={(saved) => {
          onChange({
            [section]: {
              ...perks,
              items: item
                ? perks.items.map((entry) => (entry.id === saved.id ? saved : entry))
                : [...perks.items, saved],
            },
          } as Partial<ShopInfoForm>);
          onClose();
        }}
      />
    );
  }
  return null;
}

function PerkRemoveDialog({
  section,
  name,
  onCancel,
  onConfirm,
}: {
  section: PerksSection;
  name: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const { t } = useWorkforce();
  const text = labelsOf(t.shopInfo, section);
  return (
    <ConfirmDialog
      title={text.removeConfirm.perksTitle}
      description={fill(text.removeConfirm.body, { name })}
      tone="danger"
      confirmLabel={text.perksDelete}
      cancelLabel={t.common.cancel}
      describeError={confirmError(t)}
      onCancel={onCancel}
      onConfirm={async () => {
        onConfirm();
      }}
    />
  );
}

/** One row: both languages side by side (Vietnamese first, English second), the text with its markup hint, and whether the row is shown. */
function PerkDialog({
  section,
  item,
  onClose,
  onSave,
}: {
  section: PerksSection;
  item: WebsiteAccountPerk | null;
  onClose: () => void;
  onSave: (item: WebsiteAccountPerk) => void;
}) {
  const { t } = useWorkforce();
  const text = labelsOf(t.shopInfo, section);
  // The account section keeps its field names (the rigs and the autofill hints are keyed on them); the questions have their own.
  const fieldPrefix = section === 'cosmeticsFaq' ? 'faq' : 'perk';
  // A new row gets its id once, when the dialog opens (not on every render).
  const [start] = useState(() => item ?? newPerk());
  const [visible, setVisible] = useState(start.visible);
  const [titleVi, setTitleVi] = useState(start.titleVi);
  const [titleEn, setTitleEn] = useState(start.titleEn);
  const [bodyVi, setBodyVi] = useState(start.bodyVi);
  const [bodyEn, setBodyEn] = useState(start.bodyEn);
  const [checked, setChecked] = useState(false);
  const draft = (): WebsiteAccountPerk => ({
    id: start.id,
    visible,
    titleVi,
    titleEn,
    bodyVi,
    bodyEn,
  });
  // A shown row is complete in both languages; a hidden row may be a draft (the API checks again). The fields are marked required for the reader (aria-required, the "bắt buộc" label) but carry no native `required`: the browser's own bubble
  // would stop the press before this dialog could say, beside each field, which language is missing.
  const problems = checked && visible ? perkProblems(draft()) : [];
  const titleError = fill(text.perksFieldTitle, { max: PERKS_LIMITS.itemTitle });
  const bodyError = fill(text.perksFieldBody, { max: PERKS_LIMITS.body });
  return (
    <FormDialog
      title={item ? text.perksEditTitle : text.perksAddTitle}
      onClose={onClose}
      dirty={
        visible !== start.visible ||
        titleVi !== start.titleVi ||
        titleEn !== start.titleEn ||
        bodyVi !== start.bodyVi ||
        bodyEn !== start.bodyEn
      }
      labels={formOverlayLabels(t, item ? text.perksSubmitEdit : text.perksSubmitAdd)}
      onSubmit={() => {
        const saved = draft();
        if (visible && perkProblems(saved).length > 0) {
          setChecked(true);
          focusInvalidSoon();
          return;
        }
        onSave({
          ...saved,
          titleVi: saved.titleVi.normalize('NFC').replace(/\s+/g, ' ').trim(),
          titleEn: saved.titleEn.normalize('NFC').replace(/\s+/g, ' ').trim(),
          bodyVi: saved.bodyVi.normalize('NFC').trim(),
          bodyEn: saved.bodyEn.normalize('NFC').trim(),
        });
      }}
    >
      <Stack gap="block">
        <Switch checked={visible} onCheckedChange={setVisible} label={text.perksItemShow} />
        <FormGrid cols={2}>
          <Field
            label={text.perksItemTitleVi}
            required
            requiredLabel={t.common.required}
            error={problems.includes('titleVi') ? titleError : undefined}
          >
            {(control) => (
              <TextInput
                {...control}
                required={false}
                aria-required="true"
                name={`${fieldPrefix}-title-vi`}
                autoComplete="off"
                value={titleVi}
                onChange={(event) => setTitleVi(event.target.value)}
              />
            )}
          </Field>
          <Field
            label={text.perksItemTitleEn}
            required
            requiredLabel={t.common.required}
            error={problems.includes('titleEn') ? titleError : undefined}
          >
            {(control) => (
              <TextInput
                {...control}
                required={false}
                aria-required="true"
                name={`${fieldPrefix}-title-en`}
                autoComplete="off"
                value={titleEn}
                onChange={(event) => setTitleEn(event.target.value)}
              />
            )}
          </Field>
          <Field
            label={text.perksBodyVi}
            hint={text.perksBodyHint}
            required
            requiredLabel={t.common.required}
            error={problems.includes('bodyVi') ? bodyError : undefined}
          >
            {(control) => (
              <Textarea
                {...control}
                required={false}
                aria-required="true"
                name={`${fieldPrefix}-body-vi`}
                autoComplete="off"
                spellCheck={false}
                rows={6}
                value={bodyVi}
                onChange={(event) => setBodyVi(event.target.value)}
              />
            )}
          </Field>
          <Field
            label={text.perksBodyEn}
            required
            requiredLabel={t.common.required}
            error={problems.includes('bodyEn') ? bodyError : undefined}
          >
            {(control) => (
              <Textarea
                {...control}
                required={false}
                aria-required="true"
                name={`${fieldPrefix}-body-en`}
                autoComplete="off"
                spellCheck={false}
                rows={6}
                value={bodyEn}
                onChange={(event) => setBodyEn(event.target.value)}
              />
            )}
          </Field>
        </FormGrid>
      </Stack>
    </FormDialog>
  );
}
