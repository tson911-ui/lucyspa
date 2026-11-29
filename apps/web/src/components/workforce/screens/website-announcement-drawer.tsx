'use client';

import type { WebsiteAnnouncementResponse } from '@lucy-spa/contracts';
import { Field, FormDrawer, FormGrid, FormSection, Stack, Switch, TextInput } from '@lucy-spa/ui';
import { useId, useState } from 'react';
import type { Locale } from '../../../i18n/locales';
import { ApiError } from '../../../lib/api/client';
import {
  announcementFormChanged,
  announcementInputOf,
  announcementPreview,
  emptyAnnouncementForm,
  formOfAnnouncement,
  problemField,
  type AnnouncementForm,
  type AnnouncementProblem,
} from '../../../lib/workforce/announcements';
import { formOverlayLabels } from '../../../lib/workforce/form-labels';
import { runMutation } from '../../../lib/workforce/workflows';
import { useWorkforce } from '../session';
import { ErrorState, useSubmit } from '../ui';

const PROBLEMS: ReadonlySet<string> = new Set<AnnouncementProblem>([
  'text',
  'textVi',
  'textEn',
  'markupVi',
  'markupEn',
  'linkLabelVi',
  'linkLabelEn',
  'linkLabel',
  'linkUrl',
]);

/** The API names the field it refused. */
const serverProblem = (error: unknown): AnnouncementProblem | null => {
  if (!(error instanceof ApiError) || error.code !== 'VALIDATION_FAILED' || !error.field) {
    return null;
  }
  return PROBLEMS.has(error.field) ? (error.field as AnnouncementProblem) : null;
};

/**
 * The bar as the customer will see it, in one language: a burgundy strip with white text and, only when the message has a label and a safe address,
 * its link. Drawn from the form as it is typed, so the Owner sees the result before saving.
 */
export function AnnouncementPreviewStrip({
  form,
  locale,
  label,
  empty,
}: {
  form: Pick<AnnouncementForm, 'textVi' | 'textEn' | 'linkLabelVi' | 'linkLabelEn' | 'linkUrl'>;
  locale: Locale;
  label: string;
  empty: string;
}) {
  const preview = announcementPreview(form, locale);
  return (
    <div className="ls-adminb-announce">
      <p className="ls-adminb-announce-label">{label}</p>
      <p className="ls-adminb-announce-strip" data-empty={preview ? undefined : 'true'}>
        {preview ? (
          <>
            <span lang={locale}>{preview.text}</span>{' '}
            {preview.linkLabel ? (
              <span className="ls-adminb-announce-link" lang={locale}>
                {preview.linkLabel}
              </span>
            ) : null}
          </>
        ) : (
          empty
        )}
      </p>
    </div>
  );
}

/**
 * Create or edit one announcement in a drawer (a small form). The text and the link label are written in both languages; the live preview shows the bar in each
 * language before anything is saved. The server decides every rule again (plain text, the link rule, the limit of 20). A new announcement goes to the end of the
 * bar and starts out off.
 */
export function AnnouncementDrawer({
  item,
  reload,
  onClose,
  onSaved,
}: {
  /** The announcement to edit, or null to add one. */
  item: WebsiteAnnouncementResponse | null;
  /** Reloads the list behind the drawer (after a stale version the drawer gets the current item). */
  reload: () => Promise<void>;
  onClose: () => void;
  /** Called after a successful save with the message to show; the list reloads and the drawer closes. */
  onSaved: (message: string) => Promise<void>;
}) {
  const { api, t } = useWorkforce();
  const enabledHintId = useId();
  const text = t.announcements.form;
  const submit = useSubmit();
  const [initial] = useState<AnnouncementForm>(() =>
    item ? formOfAnnouncement(item) : emptyAnnouncementForm(),
  );
  const [form, setForm] = useState<AnnouncementForm>(initial);
  const [problem, setProblem] = useState<AnnouncementProblem | null>(null);

  const change = (patch: Partial<AnnouncementForm>) => {
    setForm({ ...form, ...patch });
    setProblem(null);
    submit.clear();
  };
  const error = (field: keyof AnnouncementForm) =>
    problem && problemField(problem) === field ? text.problems[problem] : undefined;

  async function save() {
    const request = announcementInputOf(form);
    if ('problem' in request) {
      setProblem(request.problem);
      return;
    }
    setProblem(null);
    let failure: unknown = null;
    const ok = await submit.run(async () => {
      const outcome = await runMutation(
        () =>
          item
            ? api.post<WebsiteAnnouncementResponse>(
                `/api/v1/website/announcements/${item.id}/update`,
                { ...request.body, expectedVersion: item.rowVersion },
              )
            : api.post<WebsiteAnnouncementResponse>('/api/v1/website/announcements', request.body),
        // A stale version: the list reloads and the drawer asks again with the current version.
        reload,
      );
      if (!outcome.ok) failure = outcome.error;
      return outcome;
    }, '');
    if (ok) await onSaved(item ? text.saved : text.created);
    else {
      const field = serverProblem(failure);
      if (field) setProblem(field);
    }
  }

  const dirty = announcementFormChanged(form, initial);
  const summary = problem ? undefined : submit.error;
  const preview = t.announcements.preview;

  return (
    <FormDrawer
      title={item ? t.announcements.editTitle : t.announcements.createTitle}
      labels={formOverlayLabels(t, text.save)}
      busy={submit.pending}
      dirty={dirty}
      submitDisabled={item !== null && !dirty}
      error={summary ? <ErrorState error={summary} t={t} /> : undefined}
      onClose={onClose}
      onSubmit={save}
    >
      <Stack gap="page">
        <FormSection title={preview.section} description={preview.hint}>
          <AnnouncementPreviewStrip
            form={form}
            locale="vi"
            label={preview.vi}
            empty={preview.empty}
          />
          <AnnouncementPreviewStrip
            form={form}
            locale="en"
            label={preview.en}
            empty={preview.empty}
          />
        </FormSection>
        <FormSection title={text.textSection} description={text.textHint}>
          <FormGrid>
            <Field label={text.textVi} error={error('textVi')}>
              {(control) => (
                <TextInput
                  {...control}
                  name="text-vi"
                  autoComplete="off"
                  value={form.textVi}
                  onChange={(event) => change({ textVi: event.target.value })}
                />
              )}
            </Field>
            <Field label={text.textEn} error={error('textEn')}>
              {(control) => (
                <TextInput
                  {...control}
                  name="text-en"
                  autoComplete="off"
                  value={form.textEn}
                  onChange={(event) => change({ textEn: event.target.value })}
                />
              )}
            </Field>
          </FormGrid>
        </FormSection>
        <FormSection title={text.linkSection} description={text.linkHint}>
          <FormGrid>
            <Field label={text.linkLabelVi} error={error('linkLabelVi')}>
              {(control) => (
                <TextInput
                  {...control}
                  name="link-label-vi"
                  autoComplete="off"
                  value={form.linkLabelVi}
                  onChange={(event) => change({ linkLabelVi: event.target.value })}
                />
              )}
            </Field>
            <Field label={text.linkLabelEn} error={error('linkLabelEn')}>
              {(control) => (
                <TextInput
                  {...control}
                  name="link-label-en"
                  autoComplete="off"
                  value={form.linkLabelEn}
                  onChange={(event) => change({ linkLabelEn: event.target.value })}
                />
              )}
            </Field>
            <Field label={text.linkUrl} hint={text.linkUrlHint} error={error('linkUrl')}>
              {(control) => (
                <TextInput
                  {...control}
                  name="link-url"
                  spellCheck={false}
                  inputMode="url"
                  autoComplete="off"
                  value={form.linkUrl}
                  onChange={(event) => change({ linkUrl: event.target.value })}
                />
              )}
            </Field>
          </FormGrid>
        </FormSection>
        <FormSection title={text.statusSection}>
          <Switch
            checked={form.isEnabled}
            onCheckedChange={(isEnabled) => change({ isEnabled })}
            label={text.enabled}
            aria-describedby={enabledHintId}
          />
          <p className="ls-hint" id={enabledHintId}>
            {text.enabledHint}
          </p>
        </FormSection>
      </Stack>
    </FormDrawer>
  );
}
