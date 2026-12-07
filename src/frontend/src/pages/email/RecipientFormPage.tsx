import { type Component, Show, createEffect, createResource, createSignal, on } from 'solid-js';
import { useNavigate, useParams } from '@solidjs/router';
import { emailsApi } from '~/api/client';
import { Page } from '~/components/layout/Page';
import { showToast } from '~/components/ui/toast';
import { btnPrimary, formCardClass, formCardTitleClass, inputClass, labelClass } from '~/components/ui/form-styles';
import type { EmailCreate } from '~/types';
import { emailTabHref, emptyRecipientForm, errorText, toRecipientForm, toRecipientUpdate } from './email-form';

/** Add or edit an email recipient on its own page. Route: /email-settings/recipients/new, /email-settings/recipients/:id/edit. */
export const RecipientFormPage: Component = () => {
  const params = useParams();
  const navigate = useNavigate();
  const [emails] = createResource(() => emailsApi.list());
  const editId = () => (params.id ? Number(params.id) : null);
  const editing = () => emails()?.find((e) => e.id === editId());
  const [form, setForm] = createSignal<Partial<EmailCreate>>(emptyRecipientForm());
  const [saving, setSaving] = createSignal(false);

  createEffect(on(editing, (e) => e && setForm(toRecipientForm(e))));

  const updateField = <K extends keyof EmailCreate>(field: K, value: EmailCreate[K]) =>
    setForm((prev) => ({ ...prev, [field]: value }));
  const back = () => navigate(emailTabHref('recipients'));
  const notFound = () => editId() != null && !emails.loading && !editing();

  const save = async () => {
    if (!form().recipient) return;
    setSaving(true);
    try {
      const id = editId();
      if (id != null) {
        await emailsApi.update(id, toRecipientUpdate(form()));
        showToast({ title: 'Email recipient updated', variant: 'success', duration: 3000 });
      } else {
        await emailsApi.create(form() as EmailCreate);
        showToast({ title: 'Email recipient created', variant: 'success', duration: 3000 });
      }
      back();
    } catch (e) {
      showToast({ title: 'Failed to save email recipient', description: errorText(e), variant: 'error', duration: 5000 });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <div>
        <button type="button" class={btnPrimary} onClick={back}>
          Back to recipients
        </button>
      </div>

      <div>
        <h1 class="text-[22px] font-normal text-foreground">{editId() != null ? 'Edit recipient' : 'Add recipient'}</h1>
        <p class="text-[13px] text-muted-foreground">
          {editId() != null ? editing()?.recipient ?? '' : 'Add an email address that receives notifications and reports'}
        </p>
      </div>

      <Show
        when={!notFound()}
        fallback={<div class="surface py-12 text-center text-[14px] text-muted-foreground">This recipient no longer exists.</div>}
      >
        <section class={formCardClass}>
          <h2 class={formCardTitleClass}>Recipient</h2>
          <div class="grid grid-cols-2 gap-x-12 gap-y-5">
            <div>
              <label class={labelClass}>Name</label>
              <input
                type="text"
                class={inputClass}
                value={form().name || ''}
                onInput={(e) => updateField('name', e.currentTarget.value)}
                placeholder="e.g. John Doe"
              />
            </div>
            <div>
              <label class={labelClass}>Email address</label>
              <input
                type="email"
                class={inputClass}
                value={form().recipient || ''}
                onInput={(e) => updateField('recipient', e.currentTarget.value)}
                placeholder="john.doe@example.com"
              />
            </div>
          </div>
        </section>

        <div class="flex justify-end gap-3 pb-4">
          <button type="button" class={btnPrimary} onClick={back}>
            Cancel
          </button>
          <button type="button" class={btnPrimary} onClick={save} disabled={saving()}>
            {saving() ? 'Saving…' : editId() != null ? 'Save changes' : 'Add recipient'}
          </button>
        </div>
      </Show>
    </Page>
  );
};
