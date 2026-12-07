import { type Component, For, Show, createSignal, type Resource } from 'solid-js';
import { A, useNavigate } from '@solidjs/router';
import { CheckCircle2, Server } from 'lucide-solid';
import { smtpConfigsApi } from '~/api/client';
import { SmtpDeleteDialog, SmtpTestDialog, type TestStatus } from '~/components/settings/email';
import { CheckboxControl, CheckboxLabel, CheckboxRoot } from '~/components/ui/checkbox';
import { btnDanger, btnPrimary } from '~/components/ui/form-styles';
import { showToast } from '~/components/ui/toast';
import { cn } from '~/lib/utils';
import type { SmtpConfig } from '~/types';
import { securityLabel } from '~/utils/smtp-vendors';
import { errorText } from './email-form';

interface Props {
  configs: Resource<SmtpConfig[]>;
  refetch: () => void;
}

/** SMTP servers tab: one row per server; Test and Delete open dialogs, Edit opens the form page. */
export const SmtpTab: Component<Props> = (props) => {
  const navigate = useNavigate();
  const [selected, setSelected] = createSignal<SmtpConfig | null>(null);
  const [deleteOpen, setDeleteOpen] = createSignal(false);
  const [testOpen, setTestOpen] = createSignal(false);
  const [busy, setBusy] = createSignal(false);
  const [testStatus, setTestStatus] = createSignal<TestStatus>('idle');
  const [testMessage, setTestMessage] = createSignal('');
  const [testRecipient, setTestRecipient] = createSignal('');

  const openDelete = (c: SmtpConfig) => {
    setSelected(c);
    setDeleteOpen(true);
  };
  const openTest = (c: SmtpConfig) => {
    setSelected(c);
    setTestRecipient('');
    setTestStatus('idle');
    setTestMessage('');
    setTestOpen(true);
  };

  const handleDelete = async () => {
    const c = selected();
    if (!c) return;
    setBusy(true);
    try {
      await smtpConfigsApi.delete(c.id);
      setDeleteOpen(false);
      props.refetch();
      showToast({ title: 'SMTP server deleted', variant: 'success', duration: 3000 });
    } catch (e) {
      showToast({ title: 'Failed to delete SMTP server', description: errorText(e), variant: 'error', duration: 5000 });
    } finally {
      setBusy(false);
    }
  };

  const handleSetDefault = async (c: SmtpConfig) => {
    if (c.isDefault) return;
    try {
      await smtpConfigsApi.setDefault(c.id);
      props.refetch();
      showToast({ title: 'Default SMTP server updated', variant: 'success', duration: 3000 });
    } catch (e) {
      showToast({ title: 'Failed to set default SMTP server', description: errorText(e), variant: 'error', duration: 5000 });
    }
  };

  const handleTest = async () => {
    const c = selected();
    if (!c || !testRecipient()) return;
    setTestStatus('testing');
    try {
      const result = await smtpConfigsApi.testExisting(c.id, testRecipient());
      setTestStatus(result.success ? 'success' : 'error');
      setTestMessage(result.message);
      showToast({
        title: result.success ? 'Test email sent' : 'Test failed',
        description: result.message,
        variant: result.success ? 'success' : 'error',
        duration: result.success ? 3000 : 5000,
      });
    } catch (e) {
      setTestStatus('error');
      setTestMessage(`Failed to test: ${e}`);
      showToast({ title: 'Test failed', description: errorText(e), variant: 'error', duration: 5000 });
    }
  };

  const list = () => props.configs() ?? [];

  return (
    <>
      <div class="flex items-center justify-between">
        <h2 class="text-[15px] text-foreground">Saved SMTP servers</h2>
        <button type="button" class={btnPrimary} onClick={() => navigate('/email-settings/smtp/new')}>
          Add server
        </button>
      </div>
      <Show when={list().length > 0 || !props.configs.loading} fallback={<div class="h-[180px] animate-pulse rounded border border-border" />}>
        <Show
          when={list().length > 0}
          fallback={
            <div class="rounded border border-border py-12 text-center text-[14px] text-muted-foreground">
              {props.configs.error ? `Could not load SMTP servers: ${errorText(props.configs.error)}` : 'No SMTP servers yet. Press "Add server" to add one.'}
            </div>
          }
        >
          <div class="rounded border border-border px-2">
            <For each={list()}>
              {(c) => (
                <SmtpRow config={c} onDefault={() => handleSetDefault(c)} onTest={() => openTest(c)} onDelete={() => openDelete(c)} />
              )}
            </For>
          </div>
        </Show>
      </Show>

      <SmtpDeleteDialog open={deleteOpen} onOpenChange={setDeleteOpen} config={selected} onDelete={handleDelete} isLoading={busy} />
      <SmtpTestDialog
        open={testOpen}
        onOpenChange={setTestOpen}
        config={selected}
        testRecipient={testRecipient}
        setTestRecipient={setTestRecipient}
        testStatus={testStatus}
        testMessage={testMessage}
        onTest={handleTest}
      />
    </>
  );
};

const SmtpRow: Component<{ config: SmtpConfig; onDefault: () => void; onTest: () => void; onDelete: () => void }> = (props) => (
  <div class="grid grid-cols-[56px_minmax(0,1.5fr)_minmax(0,1fr)_90px_110px_auto] items-center gap-6 border-b border-border px-4 py-5 last:border-b-0">
    <div class="relative flex h-10 w-14 items-center justify-center rounded-md bg-brand text-white">
      <Server class="h-5 w-5" strokeWidth={1.75} />
      <Show when={props.config.isDefault}>
        <CheckCircle2 class="absolute -bottom-2 -right-2 h-5 w-5 rounded-full bg-card text-success" strokeWidth={2.25} />
      </Show>
    </div>

    <div class="min-w-0">
      <div class="truncate text-[15px] text-foreground">{props.config.name}</div>
      <div class="truncate text-[15px] text-brand tabular-nums">
        {props.config.host}:{props.config.port}
      </div>
    </div>

    <div class="min-w-0">
      <div class="truncate text-[15px] text-foreground">{props.config.username}</div>
      <div class="truncate text-[15px] text-foreground">{props.config.senderName}</div>
    </div>

    <div class="text-[15px] text-foreground">{securityLabel(props.config.security)}</div>

    <CheckboxRoot checked={props.config.isDefault} onChange={props.onDefault} class="flex items-center gap-2">
      <CheckboxControl class="h-[18px] w-[18px] border-brand data-[checked]:bg-brand data-[checked]:text-white" />
      <CheckboxLabel class="cursor-pointer text-[15px] font-normal text-foreground">Default</CheckboxLabel>
    </CheckboxRoot>

    <div class="flex w-[140px] flex-col gap-2">
      <button type="button" class={cn(btnPrimary, 'w-full')} onClick={props.onTest}>
        Test
      </button>
      <button type="button" class={cn(btnDanger, 'w-full')} onClick={props.onDelete}>
        Delete
      </button>
      <A href={`/email-settings/smtp/${props.config.id}/edit`} class={cn(btnPrimary, 'w-full')}>
        Edit
      </A>
    </div>
  </div>
);
