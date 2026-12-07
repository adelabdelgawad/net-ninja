import { type Component, For, Show, createSignal } from 'solid-js';
import { useNavigate } from '@solidjs/router';
import {
  useTasksQuery,
  useDeleteTaskMutation,
  useToggleTaskActiveMutation,
  useUpdateTaskMutation,
  useExecuteTaskMutation,
  useStopTaskMutation,
} from '~/api/queries';
import type { Task, RuntimeNotificationConfig } from '~/types';
import { showToast } from '~/components/ui/toast';
import { Page, PageHeader } from '~/components/layout/Page';
import { btnPrimary } from '~/components/ui/form-styles';
import { ExecutionHistoryModal } from './tasks/_components/modals/ExecutionHistoryModal';
import { RunNowDialog } from './tasks/_components/modals/RunNowDialog';
import { StopTaskDialog } from './tasks/_components/modals/StopTaskDialog';
import { ToggleTaskActiveDialog } from './tasks/_components/modals/ToggleTaskActiveDialog';
import { TaskRow } from './tasks/_components/TaskRow';

const errorText = (e: unknown) => (e instanceof Error ? e.message : 'An unexpected error occurred');
const failToast = (title: string, e: unknown) =>
  showToast({ title, description: errorText(e), variant: 'error', duration: 5000 });

/** Tasks page (MyWE "Saved cards" list): one row per task; add and edit open the task form page. */
export const Tasks: Component = () => {
  const query = useTasksQuery();
  const navigate = useNavigate();
  const deleteMutation = useDeleteTaskMutation();
  const toggleActiveMutation = useToggleTaskActiveMutation();
  const updateMutation = useUpdateTaskMutation();
  const executeMutation = useExecuteTaskMutation();
  const stopMutation = useStopTaskMutation();

  const [historyTask, setHistoryTask] = createSignal<Task | null>(null);
  const [runNowTask, setRunNowTask] = createSignal<Task | null>(null);
  const [stopTask, setStopTask] = createSignal<Task | null>(null);
  const [toggleActiveTask, setToggleActiveTask] = createSignal<Task | null>(null);

  const handleToggleActive = async (task: Task, isActive: boolean) => {
    try {
      await toggleActiveMutation.mutateAsync({ id: task.id, isActive });
      showToast({ title: `Task ${isActive ? 'activated' : 'deactivated'}`, variant: 'success', duration: 3000 });
    } catch (e) {
      failToast('Failed to toggle task status', e);
      throw e;
    }
  };

  const handleToggleBrowser = async (task: Task, showBrowser: boolean) => {
    try {
      await updateMutation.mutateAsync({ id: task.id, data: { showBrowser } });
      showToast({ title: `Browser ${showBrowser ? 'visible' : 'hidden'}`, variant: 'success', duration: 3000 });
    } catch (e) {
      failToast('Failed to toggle browser visibility', e);
    }
  };

  const handleRun = (task: Task) => {
    if (!task.isActive || task.status === 'running') return;
    setRunNowTask(task);
  };

  const handleRunNowExecute = async (task: Task, notificationOverride?: RuntimeNotificationConfig) => {
    try {
      await executeMutation.mutateAsync({ id: task.id, notificationOverride });
      showToast({ title: 'Task execution submitted', variant: 'success', duration: 3000 });
    } catch (e) {
      failToast('Failed to execute task', e);
    }
  };

  const handleDelete = async (task: Task) => {
    if (task.status === 'running') {
      showToast({ title: 'Cannot delete a running task', variant: 'error', duration: 5000 });
      return;
    }
    if (!confirm(`Are you sure you want to delete task "${task.name}"?`)) return;
    try {
      await deleteMutation.mutateAsync(task.id);
      showToast({ title: 'Task deleted', variant: 'success', duration: 3000 });
    } catch (e) {
      failToast('Failed to delete task', e);
    }
  };

  const handleConfirmStop = async (task: Task) => {
    try {
      await stopMutation.mutateAsync(task.id);
      showToast({ title: 'Task stopped', description: `Task "${task.name}" has been stopped`, variant: 'success', duration: 3000 });
    } catch (e) {
      failToast('Failed to stop task', e);
    }
  };

  const actions = {
    onToggleActive: setToggleActiveTask,
    onToggleBrowser: handleToggleBrowser,
    onRun: handleRun,
    onStop: setStopTask,
    onDelete: handleDelete,
    onHistory: setHistoryTask,
  };

  return (
    <Page>
      <section class="surface px-8 py-6">
        <PageHeader
          title="Tasks"
          subtitle="Manage scheduled network monitoring tasks"
          actions={
            <button type="button" class={btnPrimary} onClick={() => navigate('/tasks/new')}>
              Add task
            </button>
          }
        />

        <h2 class="mb-2 mt-6 text-[15px] text-foreground">Saved tasks</h2>
        <Show when={!query.isPending} fallback={<div class="h-[180px] animate-pulse rounded border border-border" />}>
          <Show
            when={(query.data ?? []).length > 0}
            fallback={
              <div class="rounded border border-border py-12 text-center text-[14px] text-muted-foreground">
                No tasks yet. Press "Add task" to create one.
              </div>
            }
          >
            <div class="rounded border border-border px-2">
              <For each={query.data}>{(task) => <TaskRow task={task} actions={actions} />}</For>
            </div>
          </Show>
        </Show>
      </section>

      <ExecutionHistoryModal
        open={historyTask() != null}
        task={historyTask()}
        onOpenChange={(open) => !open && setHistoryTask(null)}
      />
      <RunNowDialog
        open={() => runNowTask() != null}
        task={runNowTask}
        onOpenChange={(open) => !open && setRunNowTask(null)}
        onExecute={handleRunNowExecute}
      />
      <StopTaskDialog
        open={() => stopTask() != null}
        task={stopTask}
        onOpenChange={(open) => !open && setStopTask(null)}
        onConfirm={handleConfirmStop}
      />
      <ToggleTaskActiveDialog
        open={toggleActiveTask() != null}
        task={toggleActiveTask()}
        onOpenChange={(open) => !open && setToggleActiveTask(null)}
        onConfirm={handleToggleActive}
      />
    </Page>
  );
};
