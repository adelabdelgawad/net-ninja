import { createMemo, createSignal } from 'solid-js';
import { taskNotificationApi } from '~/api/client';
import type { CreateTaskRequest, Schedule, Task } from '~/types';
import type { NotificationConfig } from './_components/wizard/steps';

type TaskType = 'speed_test' | 'quota_check';
type RunMode = 'one_time' | 'scheduled' | '';

const emptyNotification = (): NotificationConfig => ({ isEnabled: false, toRecipientIds: [], ccRecipientIds: [] });

/** Form state, validation and request building for the task form page. */
export const createTaskForm = () => {
  const [name, setName] = createSignal('');
  const [lineIds, setLineIds] = createSignal<number[]>([]);
  const [taskTypes, setTaskTypes] = createSignal<TaskType[]>([]);
  const [showBrowser, setShowBrowser] = createSignal(false);
  const [runMode, setRunMode] = createSignal<RunMode>('');
  const [schedule, setSchedule] = createSignal<Schedule | null>(null);
  const [notification, setNotification] = createSignal<NotificationConfig>(emptyNotification());

  const runModeValid = () => {
    if (runMode() === '') return false;
    const sched = schedule();
    return runMode() !== 'scheduled' || (sched !== null && sched.days.length > 0 && sched.times.length > 0);
  };
  const notificationValid = () => {
    const c = notification();
    return !c.isEnabled || (c.smtpConfigId !== undefined && c.toRecipientIds.length > 0);
  };
  const isValid = createMemo(
    () => name().trim().length > 0 && lineIds().length > 0 && taskTypes().length > 0 && runModeValid() && notificationValid()
  );

  const toRequest = (): CreateTaskRequest => ({
    name: name().trim(),
    lineIds: lineIds(),
    taskTypes: taskTypes(),
    showBrowser: showBrowser(),
    runMode: runMode() as 'one_time' | 'scheduled',
    schedule: runMode() === 'scheduled' ? schedule() || undefined : undefined,
  });

  const loadTask = (task: Task) => {
    setName(task.name);
    setLineIds(task.lineIds);
    setTaskTypes(task.taskTypes);
    setShowBrowser(task.showBrowser);
    setRunMode(task.runMode);
    setSchedule(task.schedule || null);
  };

  const loadNotification = async (taskId: number) => {
    const config = await taskNotificationApi.get(taskId);
    if (!config) return;
    setNotification({
      isEnabled: config.isEnabled,
      smtpConfigId: config.smtpConfigId ?? undefined,
      emailSubject: config.emailSubject ?? undefined,
      toRecipientIds: config.toRecipientIds,
      ccRecipientIds: config.ccRecipientIds,
    });
  };

  const saveNotification = (taskId: number) => {
    const c = notification();
    return taskNotificationApi.upsert(taskId, {
      isEnabled: c.isEnabled,
      smtpConfigId: c.smtpConfigId,
      emailSubject: c.emailSubject,
      toRecipientIds: c.toRecipientIds,
      ccRecipientIds: c.ccRecipientIds,
    });
  };

  return {
    name, setName, lineIds, setLineIds, taskTypes, setTaskTypes, showBrowser, setShowBrowser,
    runMode, setRunMode, schedule, setSchedule, notification, setNotification,
    isValid, toRequest, loadTask, loadNotification, saveNotification,
  };
};
