import { type Component, For, Show, createSignal, type Resource } from 'solid-js';
import { A, useNavigate } from '@solidjs/router';
import { Mail } from 'lucide-solid';
import { emailsApi } from '~/api/client';
import { EmailRecipientDeleteDialog, ToggleRecipientActiveDialog } from '~/components/settings/email';
import { CheckboxControl, CheckboxLabel, CheckboxRoot } from '~/components/ui/checkbox';
import { btnDanger, btnPrimary } from '~/components/ui/form-styles';
import { showToast } from '~/components/ui/toast';
import { cn } from '~/lib/utils';
import type { Email } from '~/types';
import { errorText } from './email-form';

interface Props {
  emails: Resource<Email[]>;
  refetch: () => void;
}

/** Recipients tab: one row per address; Active and Delete open confirm dialogs, Edit opens the form page. */
export const RecipientsTab: Component<Props> = (props) => {
  const navigate = useNavigate();
  const [deleting, setDeleting] = createSignal<Email | null>(null);
  const [deleteOpen, setDeleteOpen] = createSignal(false);
  const [toggling, setToggling] = createSignal<Email | null>(null);
  const [toggleOpen, setToggleOpen] = createSignal(false);
  const [busy, setBusy] = createSignal(false);

  const handleDelete = async () => {
    const email = deleting();
    if (!email) return;
    setBusy(true);
    try {
      await emailsApi.delete(email.id);
      setDeleteOpen(false);
      props.refetch();
      showToast({ title: 'Email recipient deleted', variant: 'success', duration: 3000 });
    } catch (e) {
      showToast({ title: 'Failed to delete email recipient', description: errorText(e), variant: 'error', duration: 5000 });
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async () => {
    const email = toggling();
    if (!email) return;
    setBusy(true);
    try {
      await emailsApi.update(email.id, { isActive: !email.isActive });
      setToggleOpen(false);
      setToggling(null);
      props.refetch();
      showToast({ title: `Recipient ${!email.isActive ? 'activated' : 'deactivated'}`, variant: 'success', duration: 3000 });
    } catch (e) {
      showToast({ title: 'Failed to toggle recipient status', description: errorText(e), variant: 'error', duration: 5000 });
    } finally {
      setBusy(false);
    }
  };

  const list = () => props.emails() ?? [];

  return (
    <>
      <div class="flex items-center justify-between">
        <h2 class="text-[15px] text-foreground">Saved recipients</h2>
        <button type="button" class={btnPrimary} onClick={() => navigate('/email-settings/recipients/new')}>
          Add recipient
        </button>
      </div>
      <Show when={list().length > 0 || !props.emails.loading} fallback={<div class="h-[180px] animate-pulse rounded border border-border" />}>
        <Show
          when={list().length > 0}
          fallback={
            <div class="rounded border border-border py-12 text-center text-[14px] text-muted-foreground">
              {props.emails.error ? `Could not load recipients: ${errorText(props.emails.error)}` : 'No recipients yet. Press "Add recipient" to add one.'}
            </div>
          }
        >
          <div class="rounded border border-border px-2">
            <For each={list()}>
              {(email) => (
                <RecipientRow
                  email={email}
                  onToggle={() => {
                    setToggling(email);
                    setToggleOpen(true);
                  }}
                  onDelete={() => {
                    setDeleting(email);
                    setDeleteOpen(true);
                  }}
                />
              )}
            </For>
          </div>
        </Show>
      </Show>

      <EmailRecipientDeleteDialog open={deleteOpen} onOpenChange={setDeleteOpen} email={deleting} onDelete={handleDelete} isLoading={busy} />
      <ToggleRecipientActiveDialog open={toggleOpen} email={toggling} toggling={busy} onOpenChange={setToggleOpen} onConfirm={handleToggle} />
    </>
  );
};

const RecipientRow: Component<{ email: Email; onToggle: () => void; onDelete: () => void }> = (props) => (
  <div class="grid grid-cols-[56px_minmax(0,1fr)_110px_auto] items-center gap-6 border-b border-border px-4 py-5 last:border-b-0">
    <div class="flex h-10 w-14 items-center justify-center rounded-md bg-brand text-white">
      <Mail class="h-5 w-5" strokeWidth={1.75} />
    </div>

    <div class="min-w-0">
      <div class="truncate text-[15px] text-foreground">{props.email.name || '--'}</div>
      <div class="truncate text-[15px] text-brand">{props.email.recipient}</div>
    </div>

    <CheckboxRoot checked={props.email.isActive} onChange={props.onToggle} class="flex items-center gap-2">
      <CheckboxControl class="h-[18px] w-[18px] border-brand data-[checked]:bg-brand data-[checked]:text-white" />
      <CheckboxLabel class="cursor-pointer text-[15px] font-normal text-foreground">Active</CheckboxLabel>
    </CheckboxRoot>

    <div class="flex w-[140px] flex-col gap-2">
      <button type="button" class={cn(btnDanger, 'w-full')} onClick={props.onDelete}>
        Delete
      </button>
      <A href={`/email-settings/recipients/${props.email.id}/edit`} class={cn(btnPrimary, 'w-full')}>
        Edit
      </A>
    </div>
  </div>
);
