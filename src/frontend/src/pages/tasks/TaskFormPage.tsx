import { type Component, type JSX, Show, createEffect, createSignal, on } from 'solid-js';
import { useNavigate, useParams } from '@solidjs/router';
import { useCreateTaskMutation, useTasksQuery, useUpdateTaskMutation } from '~/api/queries';
import { Page } from '~/components/layout/Page';
import { btnPrimary, formCardClass } from '~/components/ui/form-styles';
import { showToast } from '~/components/ui/toast';
import {
  StepLineSelection,
  StepNotifications,
  StepRunMode,
  StepTaskName,
  StepTaskType,
} from './_components/wizard/steps';
import { createTaskForm } from './task-form';

const errorText = (e: unknown) => (e instanceof Error ? e.message : 'An unexpected error occurred');

const Card: Component<{ children: JSX.Element }> = (props) => <section class={formCardClass}>{props.children}</section>;

/** Add or edit a task on its own page. Route: /tasks/new, /tasks/:id/edit. */
export const TaskFormPage: Component = () => {
  const params = useParams();
  const navigate = useNavigate();
  const tasksQuery = useTasksQuery();
  const createMutation = useCreateTaskMutation();
  const updateMutation = useUpdateTaskMutation();
  const form = createTaskForm();
  const [saving, setSaving] = createSignal(false);

  const editId = () => (params.id ? Number(params.id) : null);
  const editingTask = () => tasksQuery.data?.find((t) => t.id === editId());
  const back = () => navigate('/tasks');

  // Prefill once the task being edited has loaded
  createEffect(
    on(
      () => editingTask()?.id,
      (id) => {
        const task = editingTask();
        if (id == null || !task) return;
        form.loadTask(task);
        form.loadNotification(id).catch((e) =>
          showToast({ title: 'Failed to load notification config', description: errorText(e), variant: 'error', duration: 5000 })
        );
      }
    )
  );

  const save = async () => {
    if (!form.isValid()) return;
    setSaving(true);
    try {
      const id = editId();
      const request = form.toRequest();
      let taskId: number;
      if (id != null) {
        await updateMutation.mutateAsync({ id, data: request });
        taskId = id;
      } else {
        taskId = (await createMutation.mutateAsync(request)).id;
      }
      await form.saveNotification(taskId);
      showToast({ title: id != null ? 'Task updated' : 'Task created', variant: 'success', duration: 3000 });
      back();
    } catch (e) {
      showToast({ title: 'Failed to save task', description: errorText(e), variant: 'error', duration: 5000 });
    } finally {
      setSaving(false);
    }
  };

  const notFound = () => editId() != null && !tasksQuery.isPending && !editingTask();
  const running = () => editingTask()?.status === 'running';

  return (
    <Page>
      <div>
        <button type="button" class={btnPrimary} onClick={back}>
          Back to tasks
        </button>
      </div>

      <div>
        <h1 class="text-[22px] font-normal text-foreground">{editId() != null ? 'Edit task' : 'Add task'}</h1>
        <p class="text-[13px] text-muted-foreground">
          {editId() != null ? editingTask()?.name ?? '' : 'Configure the task, then save'}
        </p>
      </div>

      <Show
        when={!notFound()}
        fallback={<div class="surface py-12 text-center text-[14px] text-muted-foreground">This task no longer exists.</div>}
      >
        <TaskSections form={form} originalName={editingTask()?.name} />

        <div class="flex justify-end gap-3 pb-4">
          <button type="button" class={btnPrimary} onClick={back}>
            Cancel
          </button>
          <button type="button" class={btnPrimary} onClick={save} disabled={saving() || !form.isValid() || running()}>
            {saving() ? 'Saving…' : editId() != null ? 'Save changes' : 'Add task'}
          </button>
        </div>
      </Show>
    </Page>
  );
};

const TaskSections: Component<{ form: ReturnType<typeof createTaskForm>; originalName?: string }> = (props) => (
  <>
    <Card>
      <StepTaskName
        value={props.form.name()}
        onChange={props.form.setName}
        isValid={props.form.name().trim().length > 0}
        originalName={props.originalName}
      />
    </Card>
    <Card>
      <StepLineSelection selectedLineIds={props.form.lineIds()} onChange={props.form.setLineIds} />
    </Card>
    <Card>
      <StepTaskType
        value={props.form.taskTypes()}
        onChange={props.form.setTaskTypes}
        showBrowser={props.form.showBrowser()}
        onShowBrowserChange={props.form.setShowBrowser}
      />
    </Card>
    <Card>
      <StepRunMode
        runMode={props.form.runMode()}
        schedule={props.form.schedule()}
        onRunModeChange={props.form.setRunMode}
        onScheduleChange={props.form.setSchedule}
      />
    </Card>
    <Card>
      <StepNotifications value={props.form.notification()} onChange={props.form.setNotification} />
    </Card>
  </>
);
