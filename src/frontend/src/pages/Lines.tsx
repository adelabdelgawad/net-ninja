import { type Component, For, Show, createSignal } from 'solid-js';
import { A, useNavigate } from '@solidjs/router';
import { CheckCircle2, Wifi } from 'lucide-solid';
import { showToast } from '~/components/ui/toast';
import { useLinesQuery, useDeleteLineMutation, useToggleLineActiveMutation } from '~/api/queries';
import { Page, PageHeader } from '~/components/layout/Page';
import { btnDanger, btnPrimary } from '~/components/ui/form-styles';
import { cn } from '~/lib/utils';
import { CheckboxControl, CheckboxLabel, CheckboxRoot } from '~/components/ui/checkbox';
import type { Line } from '~/types';
import { DeleteLineDialog, ToggleActiveDialog } from './lines/_components/modals';

const errorText = (e: unknown) => (e instanceof Error ? e.message : 'An unexpected error occurred');

/** Lines page (MyWE "Saved cards" list): one row per line; add and edit open the line form page. */
export const Lines: Component = () => {
  const query = useLinesQuery();
  const navigate = useNavigate();
  const deleteMutation = useDeleteLineMutation();
  const toggleActiveMutation = useToggleLineActiveMutation();

  const [deletingLine, setDeletingLine] = createSignal<Line | null>(null);
  const [togglingLine, setTogglingLine] = createSignal<Line | null>(null);
  const [toggling, setToggling] = createSignal(false);

  const handleDelete = async () => {
    const line = deletingLine();
    if (!line) return;
    try {
      await deleteMutation.mutateAsync(line.id);
      setDeletingLine(null);
      showToast({ title: 'Line deleted', variant: 'success', duration: 3000 });
    } catch (e) {
      showToast({ title: 'Failed to delete line', description: errorText(e), variant: 'error', duration: 5000 });
    }
  };

  const handleToggleActive = async () => {
    const line = togglingLine();
    if (!line) return;
    setToggling(true);
    try {
      await toggleActiveMutation.mutateAsync({ id: line.id, isActive: !line.isActive });
      setTogglingLine(null);
      showToast({ title: `Line ${line.isActive ? 'deactivated' : 'activated'}`, variant: 'success', duration: 3000 });
    } catch (e) {
      showToast({ title: 'Failed to toggle line status', description: errorText(e), variant: 'error', duration: 5000 });
    } finally {
      setToggling(false);
    }
  };

  return (
    <Page>
      <section class="surface px-8 py-6">
        <PageHeader
          title="Lines"
          subtitle="Manage your internet lines"
          actions={
            <button type="button" class={btnPrimary} onClick={() => navigate('/lines/new')}>
              Add line
            </button>
          }
        />

        <h2 class="mb-2 mt-6 text-[15px] text-foreground">Saved lines</h2>
        <Show when={!query.isPending} fallback={<div class="h-[180px] animate-pulse rounded border border-border" />}>
          <Show
            when={(query.data ?? []).length > 0}
            fallback={
              <div class="rounded border border-border py-12 text-center text-[14px] text-muted-foreground">
                {query.error ? `Could not load lines: ${query.error.message}` : 'No lines yet. Press "Add line" to add one.'}
              </div>
            }
          >
            <div class="rounded border border-border px-2">
              <For each={query.data}>
                {(line) => (
                  <LineRow line={line} onToggle={() => setTogglingLine(line)} onDelete={() => setDeletingLine(line)} />
                )}
              </For>
            </div>
          </Show>
        </Show>
      </section>

      <DeleteLineDialog
        open={deletingLine() != null}
        line={deletingLine()}
        onOpenChange={(open) => !open && setDeletingLine(null)}
        onDelete={handleDelete}
      />
      <ToggleActiveDialog
        open={togglingLine() != null}
        line={togglingLine()}
        toggling={toggling()}
        onOpenChange={(open) => !open && setTogglingLine(null)}
        onConfirm={handleToggleActive}
      />
    </Page>
  );
};

const LineRow: Component<{ line: Line; onToggle: () => void; onDelete: () => void }> = (props) => (
  <div class="grid grid-cols-[56px_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_110px_auto] items-center gap-6 border-b border-border px-4 py-5 last:border-b-0">
    <LineIcon active={props.line.isActive} />

    <div class="min-w-0">
      <div class="truncate text-[15px] text-foreground" title={props.line.description ?? undefined}>
        {props.line.name}
      </div>
      <div class="truncate text-[15px] text-brand tabular-nums">{props.line.lineNumber}</div>
    </div>

    <Detail label="ISP" value={props.line.isp} />
    <Detail label="IP address" value={props.line.ipAddress} />

    <CheckboxRoot
      checked={props.line.isActive}
      onChange={props.onToggle}
      class="flex items-center gap-2"
    >
      <CheckboxControl class="h-[18px] w-[18px] border-brand data-[checked]:bg-brand data-[checked]:text-white" />
      <CheckboxLabel class="cursor-pointer text-[15px] font-normal text-foreground">Active</CheckboxLabel>
    </CheckboxRoot>

    <div class="flex w-[140px] flex-col gap-2">
      <button type="button" class={cn(btnDanger, 'w-full')} onClick={props.onDelete}>
        Delete line
      </button>
      <A href={`/lines/${props.line.id}/edit`} class={cn(btnPrimary, 'w-full')}>
        Edit line
      </A>
    </div>
  </div>
);

/** Line tile; a green check marks an active line (like MyWE's default card). */
const LineIcon: Component<{ active: boolean }> = (props) => (
  <div class="relative flex h-10 w-14 items-center justify-center rounded-md bg-brand text-white">
    <Wifi class="h-5 w-5" strokeWidth={1.75} />
    <Show when={props.active}>
      <CheckCircle2 class="absolute -bottom-2 -right-2 h-5 w-5 rounded-full bg-card text-success" strokeWidth={2.25} />
    </Show>
  </div>
);

const Detail: Component<{ label: string; value: string | null }> = (props) => (
  <div class="min-w-0">
    <div class="text-[15px] text-foreground">{props.label}:</div>
    <div class="truncate text-[15px] text-foreground tabular-nums">{props.value || '--'}</div>
  </div>
);
