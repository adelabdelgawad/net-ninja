import { type Component, Show, createEffect, createSignal, on } from 'solid-js';
import { useNavigate, useParams } from '@solidjs/router';
import { useCreateLineMutation, useLinesQuery, useUpdateLineMutation } from '~/api/queries';
import { btnPrimary } from '~/components/ui/form-styles';
import { showToast } from '~/components/ui/toast';
import type { LineCreate } from '~/types';
import { BasicInfoSection, CredentialsSection, NetworkSection } from './_components/form-sections';
import { emptyLineForm, toLineForm, toLineUpdate } from './line-form';
import { Page } from '~/components/layout/Page';

/** Add or edit a line on its own page (MyWE "Personal Information" layout). Route: /lines/new, /lines/:id/edit. */
export const LineFormPage: Component = () => {
  const params = useParams();
  const navigate = useNavigate();
  const linesQuery = useLinesQuery();
  const createMutation = useCreateLineMutation();
  const updateMutation = useUpdateLineMutation();

  const editId = () => (params.id ? Number(params.id) : null);
  const editingLine = () => linesQuery.data?.find((l) => l.id === editId());
  const [form, setForm] = createSignal<LineCreate>(emptyLineForm);
  const [saving, setSaving] = createSignal(false);

  // Prefill once the line being edited has loaded
  createEffect(on(editingLine, (line) => line && setForm(toLineForm(line))));

  const updateField = (field: keyof LineCreate, value: string) => setForm((prev) => ({ ...prev, [field]: value }));
  const back = () => navigate('/lines');

  const save = async () => {
    setSaving(true);
    try {
      const id = editId();
      if (id != null) {
        await updateMutation.mutateAsync({ id, data: toLineUpdate(form()) });
        showToast({ title: 'Line updated', variant: 'success', duration: 3000 });
      } else {
        await createMutation.mutateAsync(form());
        showToast({ title: 'Line created', variant: 'success', duration: 3000 });
      }
      back();
    } catch (e) {
      showToast({
        title: 'Failed to save line',
        description: e instanceof Error ? e.message : 'An unexpected error occurred',
        variant: 'error',
        duration: 5000,
      });
    } finally {
      setSaving(false);
    }
  };

  const notFound = () => editId() != null && !linesQuery.isPending && !editingLine();

  return (
    <Page>
        <div>
          <button type="button" class={btnPrimary} onClick={back}>
            Back to lines
          </button>
        </div>

        <div>
          <h1 class="text-[22px] font-normal text-foreground">{editId() != null ? 'Edit line' : 'Add line'}</h1>
          <p class="text-[13px] text-muted-foreground">
            {editId() != null ? editingLine()?.name ?? '' : 'Fill in the line details, then save'}
          </p>
        </div>

        <Show
          when={!notFound()}
          fallback={<div class="surface py-12 text-center text-[14px] text-muted-foreground">This line no longer exists.</div>}
        >
          <BasicInfoSection formData={form()} onUpdateField={updateField} />
          <NetworkSection formData={form()} onUpdateField={updateField} />
          <CredentialsSection formData={form()} onUpdateField={updateField} />

          <div class="flex justify-end gap-3 pb-4">
            <button type="button" class={btnPrimary} onClick={back}>
              Cancel
            </button>
            <button type="button" class={btnPrimary} onClick={save} disabled={saving()}>
              {saving() ? 'Saving…' : editId() != null ? 'Save changes' : 'Add line'}
            </button>
          </div>
        </Show>
    </Page>
  );
};
