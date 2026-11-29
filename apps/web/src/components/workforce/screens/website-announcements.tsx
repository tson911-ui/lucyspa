'use client';

import type {
  WebsiteAnnouncementListResponse,
  WebsiteAnnouncementResponse,
} from '@lucy-spa/contracts';
import {
  ConfirmDialog,
  Field,
  FormSection,
  Icon,
  ListRow,
  NumberInput,
  RowActions,
  SortableList,
  Stack,
  Switch,
} from '@lucy-spa/ui';
import { useId, useState } from 'react';
import { fill } from '../../../i18n/workforce';
import {
  announcementName,
  formOfSettings,
  intervalOf,
  settingsChanged,
  shownCount,
  type SettingsForm,
} from '../../../lib/workforce/announcements';
import { confirmError } from '../../../lib/workforce/form-labels';
import { inOrder } from '../../../lib/workforce/slides';
import { opensInput } from '../../../lib/workforce/opens-input';
import { errorMessage, runMutation } from '../../../lib/workforce/workflows';
import { useWorkforce } from '../session';
import {
  Badge,
  Button,
  Empty,
  ErrorState,
  Notice,
  Spinner,
  useResource,
  useSubmit,
  useSuccessToast,
} from '../ui';
import { AnnouncementDrawer } from './website-announcement-drawer';

/** Which announcement the drawer shows: `{ id: null }` adds one, `{ id }` edits it, `null` is closed. */
export type AnnouncementEditing = { id: string | null } | null;

/**
 * The "Dải thông báo" tab of the website content page (Owner, 2026-10-21): the whole bar's switch and timing, then every announcement in the order the bar shows
 * them, rearranged by dragging (or the up / down buttons), with the row menu (edit, turn on or off, delete) and a drawer for adding and editing. The order is
 * saved the moment it changes, in one call; the list shows the new order at once and goes back if the save is refused. At most 20 announcements (the API's limit).
 */
export function AnnouncementsPanel({
  editing,
  onEditing,
}: {
  editing: AnnouncementEditing;
  onEditing: (editing: AnnouncementEditing) => void;
}) {
  const { api, t, locale } = useWorkforce();
  const notify = useSuccessToast();
  const bar = useResource(
    () => api.get<WebsiteAnnouncementListResponse>('/api/v1/website/announcements'),
    [api],
  );
  const [order, setOrder] = useState<string[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [removing, setRemoving] = useState<WebsiteAnnouncementResponse | null>(null);
  const text = t.announcements;

  const items = inOrder(bar.data?.items ?? [], order);
  const settings = bar.data?.settings ?? null;
  const nameOf = (item: WebsiteAnnouncementResponse) =>
    announcementName(item, locale, text.untitled);

  async function reorder(ids: string[]) {
    setProblem(null);
    setSaving(true);
    // Optimistic: the list shows the new order now; a refusal puts the saved order back.
    setOrder(ids);
    const outcome = await runMutation(
      () =>
        api.post<WebsiteAnnouncementListResponse>('/api/v1/website/announcements/reorder', {
          orderedIds: ids,
        }),
      () => bar.reload(),
    );
    if (outcome.ok) {
      await bar.reload();
      notify(text.reordered);
    } else {
      setProblem(errorMessage(outcome.error, t));
    }
    setOrder(null);
    setSaving(false);
  }

  async function toggle(item: WebsiteAnnouncementResponse) {
    setProblem(null);
    const outcome = await runMutation(
      () =>
        api.post<WebsiteAnnouncementResponse>(`/api/v1/website/announcements/${item.id}/enabled`, {
          expectedVersion: item.rowVersion,
          isEnabled: !item.isEnabled,
        }),
      () => bar.reload(),
    );
    if (outcome.ok) {
      await bar.reload();
      notify(item.isEnabled ? text.hidden : text.shown);
    } else {
      setProblem(errorMessage(outcome.error, t));
    }
  }

  const editingItem =
    editing?.id != null ? (items.find((item) => item.id === editing.id) ?? null) : null;
  const max = bar.data?.maxItems ?? 20;
  const full = items.length >= max;
  const shown = settings ? shownCount(items, settings.enabled) : 0;

  return (
    <>
      {problem ? <Notice tone="error">{problem}</Notice> : null}
      {bar.error ? (
        <ErrorState error={bar.error} t={t} onRetry={() => void bar.reload()} />
      ) : bar.loading && !bar.data ? (
        <Spinner label={t.common.loading} />
      ) : (
        <Stack gap="page">
          {settings ? (
            // A new key per saved version: the form starts again from what was saved.
            <SettingsSection
              key={settings.rowVersion}
              settings={settings}
              reload={() => bar.reload()}
            />
          ) : null}
          <FormSection
            title={text.listLabel}
            actions={
              <Button
                variant="primary"
                icon="plus"
                disabled={full}
                onClick={() => onEditing({ id: null })}
              >
                {opensInput(text.create)}
              </Button>
            }
          >
            {full ? <p className="ls-hint">{fill(text.limitReached, { max })}</p> : null}
            {settings && !settings.enabled && items.length > 0 ? (
              <Notice tone="warning">{text.barOff}</Notice>
            ) : settings && settings.enabled && items.length > 0 && shown === 0 ? (
              <Notice tone="warning">{text.noneShown}</Notice>
            ) : null}
            {items.length === 0 ? (
              <Empty>{text.empty}</Empty>
            ) : (
              <>
                <p className="ls-hint">
                  {text.reorderHint} {fill(text.shownCount, { count: shown })}
                </p>
                <SortableList<WebsiteAnnouncementResponse>
                  items={items}
                  getId={(item) => item.id}
                  getLabel={nameOf}
                  labels={text.sortable}
                  variant="bare"
                  ariaLabel={text.listLabel}
                  disabled={saving}
                  onReorder={(ids) => void reorder(ids)}
                  renderItem={(item, state) => (
                    <ListRow
                      icon={<Icon name="info" />}
                      title={nameOf(item)}
                      meta={[
                        fill(text.position, { position: state.index + 1 }),
                        item.linkUrl === null
                          ? text.noLink
                          : fill(text.linkLine, {
                              label: announcementName(
                                {
                                  textVi: item.linkLabelVi,
                                  textEn: item.linkLabelEn,
                                },
                                locale,
                                '',
                              ),
                            }),
                      ].join(' · ')}
                      badge={
                        <Badge tone={item.isEnabled ? 'success' : 'neutral'}>
                          {item.isEnabled ? text.status.ON : text.status.OFF}
                        </Badge>
                      }
                      actions={
                        <RowActions
                          menuLabel={fill(text.actionsFor, { name: nameOf(item) })}
                          items={[
                            {
                              id: 'edit',
                              label: opensInput(text.edit),
                              icon: 'edit',
                              onSelect: () => onEditing({ id: item.id }),
                            },
                            {
                              id: 'toggle',
                              label: item.isEnabled ? text.hide : text.show,
                              icon: item.isEnabled ? 'eye-off' : 'eye',
                              onSelect: () => void toggle(item),
                            },
                            {
                              id: 'delete',
                              label: text.remove.confirm,
                              icon: 'trash',
                              tone: 'danger',
                              onSelect: () => {
                                setProblem(null);
                                setRemoving(item);
                              },
                            },
                          ]}
                        />
                      }
                    />
                  )}
                />
              </>
            )}
          </FormSection>
        </Stack>
      )}
      {editing && (editing.id === null || editingItem) ? (
        <AnnouncementDrawer
          // A new key per announcement: the form starts from that one, and again after a save.
          key={editing.id ?? 'new'}
          item={editingItem}
          reload={() => bar.reload()}
          onClose={() => onEditing(null)}
          onSaved={async (message) => {
            await bar.reload();
            onEditing(null);
            notify(message);
          }}
        />
      ) : null}
      {removing ? (
        <ConfirmDialog
          title={text.remove.title}
          description={
            removing.isEnabled && settings?.enabled
              ? `${text.remove.live} ${text.remove.body}`
              : text.remove.body
          }
          facts={[{ label: text.remove.fact, value: nameOf(removing) }]}
          tone="danger"
          confirmLabel={text.remove.confirm}
          busyLabel={text.remove.busy}
          cancelLabel={t.common.cancel}
          referenceLabel={t.errors.reference}
          describeError={confirmError(t)}
          onCancel={() => setRemoving(null)}
          onConfirm={async () => {
            const target = removing;
            const outcome = await runMutation(
              () => api.post(`/api/v1/website/announcements/${target.id}/delete`, {}),
              () => bar.reload(),
            );
            if (!outcome.ok) throw outcome.error;
            await bar.reload();
            setRemoving(null);
            notify(text.remove.deleted);
          }}
        />
      ) : null}
    </>
  );
}

/** The whole bar's switch and the seconds between two messages, saved together (versioned). */
function SettingsSection({
  settings,
  reload,
}: {
  settings: WebsiteAnnouncementListResponse['settings'];
  reload: () => Promise<void>;
}) {
  const { api, t } = useWorkforce();
  const notify = useSuccessToast();
  const submit = useSubmit();
  const hintId = useId();
  const text = t.announcements.settings;
  const [initial] = useState<SettingsForm>(() => formOfSettings(settings));
  const [form, setForm] = useState<SettingsForm>(initial);
  const [invalid, setInvalid] = useState(false);
  const dirty = settingsChanged(form, initial);

  async function save() {
    const seconds = intervalOf(form.interval);
    if (seconds === null) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    const ok = await submit.run(
      () =>
        runMutation(
          () =>
            api.post<WebsiteAnnouncementListResponse>('/api/v1/website/announcements/settings', {
              expectedVersion: settings.rowVersion,
              enabled: form.enabled,
              intervalSeconds: seconds,
            }),
          reload,
        ),
      '',
    );
    if (ok) {
      await reload();
      notify(text.saved);
    }
  }

  return (
    <FormSection title={text.section} description={text.hint}>
      <div className="ls-adminb-announce-settings">
        <div>
          <Switch
            checked={form.enabled}
            onCheckedChange={(enabled) => {
              setForm({ ...form, enabled });
              submit.clear();
            }}
            label={text.enabled}
            aria-describedby={hintId}
          />
          <p className="ls-hint" id={hintId}>
            {text.enabledHint}
          </p>
        </div>
        <Field
          label={text.interval}
          hint={text.intervalHint}
          error={invalid ? text.problems.interval : undefined}
        >
          {(control) => (
            <NumberInput
              {...control}
              className="ls-adminb-announce-seconds"
              name="interval-seconds"
              min={3}
              max={30}
              step={1}
              value={form.interval}
              onChange={(event) => {
                setForm({ ...form, interval: event.target.value });
                setInvalid(false);
                submit.clear();
              }}
            />
          )}
        </Field>
        {submit.error ? <ErrorState error={submit.error} t={t} /> : null}
        <div>
          <Button variant="primary" disabled={!dirty || submit.pending} onClick={() => void save()}>
            {text.save}
          </Button>
        </div>
      </div>
    </FormSection>
  );
}
