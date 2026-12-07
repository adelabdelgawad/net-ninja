import { type Component, Show, createEffect, createResource, createSignal, on } from 'solid-js';
import { useNavigate, useParams } from '@solidjs/router';
import { smtpConfigsApi } from '~/api/client';
import { Page } from '~/components/layout/Page';
import { Switch } from '~/components/ui/switch';
import { showToast } from '~/components/ui/toast';
import {
  btnPrimary,
  formCardClass,
  formCardTitleClass,
  inputClass,
  labelClass,
} from '~/components/ui/form-styles';
import type { SmtpConfigCreate } from '~/types';
import { VENDOR_CONFIGS, applyVendorDefaults, type SmtpVendor } from '~/utils/smtp-vendors';
import {
  emailTabHref,
  emptySmtpForm,
  errorText,
  smtpCreateIssue,
  toSmtpForm,
  toSmtpUpdate,
} from './email-form';
import { SelectMenu } from '~/components/ui/select-menu';

type Form = Partial<SmtpConfigCreate>;
type Update = <K extends keyof SmtpConfigCreate>(field: K, value: SmtpConfigCreate[K]) => void;

/** Add or edit an SMTP server on its own page. Route: /email-settings/smtp/new, /email-settings/smtp/:id/edit. */
export const SmtpFormPage: Component = () => {
  const params = useParams();
  const navigate = useNavigate();
  const [configs] = createResource(() => smtpConfigsApi.list());
  const editId = () => (params.id ? Number(params.id) : null);
  const editing = () => configs()?.find((c) => c.id === editId());
  const [form, setForm] = createSignal<Form>(emptySmtpForm());
  const [saving, setSaving] = createSignal(false);

  createEffect(on(editing, (c) => c && setForm(toSmtpForm(c))));

  const update: Update = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));
  const back = () => navigate(emailTabHref('smtp'));
  const notFound = () => editId() != null && !configs.loading && !editing();

  const changeVendor = (vendor: SmtpVendor) => {
    const f = form();
    setForm(
      applyVendorDefaults(vendor, {
        name: f.name,
        username: f.username,
        password: f.password,
        senderEmail: f.senderEmail,
        senderName: f.senderName,
      })
    );
  };

  const save = async () => {
    const id = editId();
    if (id == null) {
      const issue = smtpCreateIssue(form());
      if (issue !== null) {
        if (issue) showToast({ ...issue, variant: 'error' });
        return;
      }
    }
    setSaving(true);
    try {
      if (id != null) {
        await smtpConfigsApi.update(id, toSmtpUpdate(form()));
        showToast({ title: 'SMTP server updated', variant: 'success', duration: 3000 });
      } else {
        await smtpConfigsApi.create(form() as SmtpConfigCreate);
        showToast({ title: 'SMTP server created', variant: 'success', duration: 3000 });
      }
      back();
    } catch (e) {
      showToast({ title: 'Failed to save SMTP server', description: errorText(e), variant: 'error', duration: 5000 });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Page>
      <div>
        <button type="button" class={btnPrimary} onClick={back}>
          Back to SMTP servers
        </button>
      </div>

      <div>
        <h1 class="text-[22px] font-normal text-foreground">{editId() != null ? 'Edit SMTP server' : 'Add SMTP server'}</h1>
        <p class="text-[13px] text-muted-foreground">
          {editId() != null ? editing()?.name ?? '' : 'Configure a mail server for sending notifications and reports'}
        </p>
      </div>

      <Show
        when={!notFound()}
        fallback={<div class="surface py-12 text-center text-[14px] text-muted-foreground">This SMTP server no longer exists.</div>}
      >
        <ServerSection form={form()} update={update} onVendor={changeVendor} />
        <SenderSection form={form()} update={update} isEdit={editId() != null} />

        <div class="flex justify-end gap-3 pb-4">
          <button type="button" class={btnPrimary} onClick={back}>
            Cancel
          </button>
          <button type="button" class={btnPrimary} onClick={save} disabled={saving()}>
            {saving() ? 'Saving…' : editId() != null ? 'Save changes' : 'Add server'}
          </button>
        </div>
      </Show>
    </Page>
  );
};

const ServerSection: Component<{ form: Form; update: Update; onVendor: (v: SmtpVendor) => void }> = (props) => {
  const vendor = () => props.form.vendor || 'gmail';
  return (
    <section class={formCardClass}>
      <h2 class={formCardTitleClass}>Server</h2>
      <div class="grid grid-cols-2 gap-x-12 gap-y-5">
        <div>
          <label class={labelClass}>Email provider</label>
          <SelectMenu
            ariaLabel="Email provider"
            options={[
              { value: 'gmail', label: 'Gmail' },
              { value: 'exchange', label: 'Microsoft Exchange' },
              { value: 'outlook365', label: 'Outlook 365' },
            ]}
            value={vendor()}
            onChange={(v) => props.onVendor(v as SmtpVendor)}
          />
          <p class="mt-1.5 text-[13px] text-muted-foreground">{VENDOR_CONFIGS[vendor()].description}</p>
        </div>
        <div>
          <label class={labelClass}>Name</label>
          <input
            type="text"
            class={inputClass}
            value={props.form.name || ''}
            onInput={(e) => props.update('name', e.currentTarget.value)}
            placeholder="e.g. Gmail, Office 365"
          />
        </div>
        <div>
          <label class={labelClass}>
            Host
            {vendor() === 'exchange' && <span class="ml-1 text-destructive">*</span>}
          </label>
          <input
            type="text"
            class={inputClass}
            value={props.form.host || ''}
            onInput={(e) => props.update('host', e.currentTarget.value)}
            placeholder={vendor() === 'exchange' ? 'mail.company.com' : ''}
            disabled={!VENDOR_CONFIGS[vendor()].hostEditable}
          />
        </div>
        <div>
          <label class={labelClass}>Port</label>
          <input
            type="number"
            class={inputClass}
            value={props.form.port || 587}
            onInput={(e) => props.update('port', parseInt(e.currentTarget.value, 10))}
          />
        </div>
        <div class="col-span-2 flex items-center justify-between rounded border border-border px-4 py-3">
          <div>
            <div class="text-[14px] text-foreground">Use TLS</div>
            <p class="text-[13px] text-muted-foreground">Encrypt the connection with TLS</p>
          </div>
          <Switch checked={props.form.useTls ?? true} onChange={(checked) => props.update('useTls', checked)} />
        </div>
      </div>
    </section>
  );
};

const SenderSection: Component<{ form: Form; update: Update; isEdit: boolean }> = (props) => (
  <section class={formCardClass}>
    <h2 class={formCardTitleClass}>Sign-in and sender</h2>
    <div class="grid grid-cols-2 gap-x-12 gap-y-5">
      <div>
        <label class={labelClass}>Username</label>
        <input
          type="text"
          class={inputClass}
          value={props.form.username || ''}
          onInput={(e) => props.update('username', e.currentTarget.value)}
          placeholder="user@example.com"
        />
      </div>
      <div>
        <label class={labelClass}>Password</label>
        <input
          type="password"
          class={inputClass}
          value={props.form.password || ''}
          onInput={(e) => props.update('password', e.currentTarget.value)}
          placeholder={props.isEdit ? 'Leave empty to keep current' : 'Enter password'}
        />
      </div>
      <div>
        <label class={labelClass}>Sender email</label>
        <input
          type="email"
          class={inputClass}
          value={props.form.senderEmail || ''}
          onInput={(e) => props.update('senderEmail', e.currentTarget.value)}
          placeholder="noreply@example.com"
        />
      </div>
      <div>
        <label class={labelClass}>Sender name</label>
        <input
          type="text"
          class={inputClass}
          value={props.form.senderName || 'NetBOT'}
          onInput={(e) => props.update('senderName', e.currentTarget.value)}
        />
      </div>
    </div>
  </section>
);
