import { type Component, Show } from 'solid-js';
import { A } from '@solidjs/router';
import { CheckCircle2, Gauge, Wifi } from 'lucide-solid';
import { useTaskNotificationQuery, useToggleTaskNotificationMutation } from '~/api/queries';
import { CheckboxControl, CheckboxLabel, CheckboxRoot } from '~/components/ui/checkbox';
import { btnDanger, btnPrimary } from '~/components/ui/form-styles';
import { showToast } from '~/components/ui/toast';
import { cn } from '~/lib/utils';
import type { Task } from '~/types';

const TYPE_LABELS: Record<string, string> = { speed_test: 'Speed test', quota_check: 'Quota check' };
const MODE_LABELS: Record<string, string> = { one_time: 'One-time', scheduled: 'Scheduled' };
const fmtDate = (value?: string | null) => (value ? new Date(value).toLocaleString() : '--');

export interface TaskRowActions {
  onToggleActive: (task: Task) => void;
  onToggleBrowser: (task: Task, show: boolean) => void;
  onRun: (task: Task) => void;
  onStop: (task: Task) => void;
  onDelete: (task: Task) => void;
  onHistory: (task: Task) => void;
}

const smallCheckbox = 'h-[16px] w-[16px] border-brand data-[checked]:bg-brand data-[checked]:text-white';

/** One task row: icon, name and mode, lines, status and run times, toggles, and the action column. */
export const TaskRow: Component<{ task: Task; actions: TaskRowActions }> = (props) => {
  const running = () => props.task.status === 'running';
  return (
    <div class="grid grid-cols-[56px_minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1.3fr)_130px_140px] items-center gap-6 border-b border-border px-4 py-5 last:border-b-0">
      <TaskIcon task={props.task} />

      <div class="min-w-0">
        <div class="truncate text-[15px] text-foreground" title={props.task.name}>{props.task.name}</div>
        <div class="truncate text-[15px] text-brand">{MODE_LABELS[props.task.runMode] ?? props.task.runMode}</div>
        <div class="truncate text-[13px] text-muted-foreground">
          {props.task.taskTypes.map((t) => TYPE_LABELS[t] ?? t).join(', ')}
        </div>
      </div>

      <div class="min-w-0">
        <div class="text-[15px] text-foreground">Lines:</div>
        <div class="truncate text-[15px] text-foreground" title={props.task.lines.map((l) => l.name).join(', ')}>
          {props.task.lines.map((l) => l.name).join(', ') || '--'}
        </div>
      </div>

      <div class="min-w-0 text-[15px] text-foreground">
        <div>Status: <StatusText status={props.task.status} /></div>
        <div class="truncate text-[13px] text-muted-foreground">Last run: {fmtDate(props.task.lastRunAt)}</div>
        <div class="truncate text-[13px] text-muted-foreground">Next run: {fmtDate(props.task.nextRunAt)}</div>
      </div>

      <TaskToggles task={props.task} actions={props.actions} />

      <div class="flex w-[140px] flex-col gap-2">
        <Show
          when={running()}
          fallback={
            <button
              type="button"
              class={cn(btnPrimary, 'w-full')}
              disabled={!props.task.isActive}
              onClick={() => props.actions.onRun(props.task)}
            >
              Run now
            </button>
          }
        >
          <button type="button" class={cn(btnPrimary, 'w-full')} onClick={() => props.actions.onStop(props.task)}>
            Stop
          </button>
        </Show>
        <button type="button" class={cn(btnDanger, 'w-full')} disabled={running()} onClick={() => props.actions.onDelete(props.task)}>
          Delete
        </button>
        <Show
          when={!running()}
          fallback={<span class={cn(btnPrimary, 'w-full cursor-not-allowed opacity-50')}>Edit</span>}
        >
          <A href={`/tasks/${props.task.id}/edit`} class={cn(btnPrimary, 'w-full')}>Edit</A>
        </Show>
        <button type="button" class={cn(btnPrimary, 'w-full')} onClick={() => props.actions.onHistory(props.task)}>
          History
        </button>
      </div>
    </div>
  );
};

const StatusText: Component<{ status: string }> = (props) => (
  <span
    class={cn(
      'capitalize',
      props.status === 'failed' && 'text-destructive',
      props.status === 'completed' && 'text-success',
      props.status === 'running' && 'text-brand'
    )}
  >
    {props.status}
  </span>
);

/** Task tile; a green check marks an active task. */
const TaskIcon: Component<{ task: Task }> = (props) => {
  const Icon = () => (props.task.taskTypes.includes('speed_test') ? Gauge : Wifi);
  return (
    <div class="relative flex h-10 w-14 items-center justify-center rounded-md bg-brand text-white">
      {Icon()({ class: 'h-5 w-5', 'stroke-width': 1.75 })}
      <Show when={props.task.isActive}>
        <CheckCircle2 class="absolute -bottom-2 -right-2 h-5 w-5 rounded-full bg-card text-success" strokeWidth={2.25} />
      </Show>
    </div>
  );
};

const TaskToggles: Component<{ task: Task; actions: TaskRowActions }> = (props) => (
  <div class="flex flex-col gap-2">
    <CheckboxRoot checked={props.task.isActive} onChange={() => props.actions.onToggleActive(props.task)} class="flex items-center gap-2">
      <CheckboxControl class="h-[18px] w-[18px] border-brand data-[checked]:bg-brand data-[checked]:text-white" />
      <CheckboxLabel class="cursor-pointer text-[15px] font-normal text-foreground">Active</CheckboxLabel>
    </CheckboxRoot>
    <CheckboxRoot
      checked={props.task.showBrowser}
      onChange={(checked) => props.actions.onToggleBrowser(props.task, checked)}
      class="flex items-center gap-2"
    >
      <CheckboxControl class={smallCheckbox} />
      <CheckboxLabel class="cursor-pointer text-[13px] font-normal text-muted-foreground">Show browser</CheckboxLabel>
    </CheckboxRoot>
    <NotifyToggle taskId={props.task.id} />
  </div>
);

const NotifyToggle: Component<{ taskId: number }> = (props) => {
  const query = useTaskNotificationQuery(props.taskId);
  const mutation = useToggleTaskNotificationMutation();

  const toggle = async (isEnabled: boolean) => {
    try {
      await mutation.mutateAsync({ taskId: props.taskId, isEnabled });
      showToast({ title: `Notifications ${isEnabled ? 'enabled' : 'disabled'}`, variant: 'success', duration: 3000 });
    } catch (e) {
      showToast({
        title: 'Failed to toggle notification',
        description: e instanceof Error ? e.message : 'An unexpected error occurred',
        variant: 'error',
        duration: 5000,
      });
    }
  };

  return (
    <CheckboxRoot
      checked={query.data?.isEnabled ?? false}
      disabled={query.isLoading || mutation.isPending}
      onChange={toggle}
      class="flex items-center gap-2"
    >
      <CheckboxControl class={smallCheckbox} />
      <CheckboxLabel class="cursor-pointer text-[13px] font-normal text-muted-foreground">Notify</CheckboxLabel>
    </CheckboxRoot>
  );
};
