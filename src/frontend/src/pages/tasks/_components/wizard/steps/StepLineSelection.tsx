import { type Component, createResource, For, Show } from 'solid-js';
import { linesApi } from '~/api/client';
import { Check } from 'lucide-solid';
import { cn } from '~/lib/utils';

export interface StepLineSelectionProps {
  selectedLineIds: number[];
  onChange: (lineIds: number[]) => void;
}

export const StepLineSelection: Component<StepLineSelectionProps> = (props) => {
  const [lines] = createResource(async () => {
    try {
      return await linesApi.list();
    } catch (e) {
      console.error('[StepLineSelection] Failed to load lines:', e);
      return [];
    }
  });

  const handleToggle = (lineId: number) => {
    const currentIds = props.selectedLineIds;
    if (currentIds.includes(lineId)) {
      props.onChange(currentIds.filter(id => id !== lineId));
    } else {
      props.onChange([...currentIds, lineId]);
    }
  };

  const handleSelectAll = () => {
    const allLineIds = lines()?.map(l => l.id) || [];
    props.onChange(allLineIds);
  };

  const handleDeselectAll = () => {
    props.onChange([]);
  };

  const isAllSelected = () => {
    const lineList = lines() || [];
    return lineList.length > 0 && props.selectedLineIds.length === lineList.length;
  };

  const isSelected = (lineId: number) => props.selectedLineIds.includes(lineId);

  return (
    <div class="space-y-6">
      <div>
        <h3 class="text-lg font-medium text-foreground mb-2">Select Lines</h3>
        <p class="text-sm text-muted-foreground">
          Choose which internet lines should be included in this task. You can select one or multiple lines.
        </p>
      </div>

      <Show when={!lines.loading && lines()}>
        <div class="flex items-center justify-between mb-3">
          <div class="text-xs text-muted-foreground">
            {props.selectedLineIds.length} of {lines()?.length || 0} selected
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              class="text-xs text-primary hover:underline disabled:text-muted-foreground disabled:cursor-not-allowed"
              onClick={handleSelectAll}
              disabled={isAllSelected()}
            >
              Select All
            </button>
            <span class="text-xs text-muted-foreground">|</span>
            <button
              type="button"
              class="text-xs text-primary hover:underline disabled:text-muted-foreground disabled:cursor-not-allowed"
              onClick={handleDeselectAll}
              disabled={props.selectedLineIds.length === 0}
            >
              Deselect All
            </button>
          </div>
        </div>
      </Show>

      <div class="space-y-2 max-h-[350px] overflow-y-auto">
        <Show when={lines.loading}>
          <div class="text-center py-8 text-sm text-muted-foreground">
            Loading lines...
          </div>
        </Show>

        <Show when={!lines.loading && lines()?.length === 0}>
          <div class="text-center py-8">
            <p class="text-sm text-muted-foreground mb-2">No lines configured.</p>
            <p class="text-xs text-muted-foreground">
              You need to create at least one line before creating a task.
            </p>
          </div>
        </Show>

        <Show when={!lines.loading && lines() && lines()!.length > 0}>
          <For each={lines()}>
            {(line) => (
              <button
                type="button"
                onClick={() => handleToggle(line.id)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleToggle(line.id);
                  }
                }}
                class={cn(
                  'group relative w-full flex items-start gap-3 p-3 rounded-md border transition-all cursor-pointer text-left',
                  'bg-secondary border-border',
                  // Hover state
                  'hover:border-primary/50 hover:bg-secondary/80 hover:shadow-sm',
                  // Focus state
                  'focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2 focus:ring-offset-card',
                  // Active/pressed state
                  'active:scale-[0.99]',
                  // Selected state - call isSelected() directly for reactivity
                  isSelected(line.id) && 'border-primary bg-primary/10 shadow-sm'
                )}
                aria-pressed={isSelected(line.id)}
                role="checkbox"
                aria-checked={isSelected(line.id)}
              >
                <div
                  class={cn(
                    'w-5 h-5 flex items-center justify-center rounded border-2 transition-colors shrink-0 mt-0.5',
                    'border-border bg-card',
                    'group-hover:border-primary/50',
                    isSelected(line.id)
                      ? 'border-primary bg-primary'
                      : 'border-border bg-card'
                  )}
                >
                  <Show when={isSelected(line.id)}>
                    <Check class="w-3.5 h-3.5 text-white" />
                  </Show>
                </div>
                  <div class="flex-1 min-w-0">
                    <div class="flex items-center gap-2 mb-1">
                      <span class="text-sm font-medium text-foreground">
                        {line.name}
                      </span>
                      <span class="text-xs text-muted-foreground">
                        ({line.lineNumber})
                      </span>
                    </div>
                    <div class="flex items-center gap-3 text-xs text-muted-foreground">
                      <Show when={line.isp}>
                        <span>{line.isp}</span>
                      </Show>
                      <Show when={line.ipAddress}>
                        <span class="text-muted-foreground">•</span>
                        <span>{line.ipAddress}</span>
                      </Show>
                    </div>
                    <Show when={line.description}>
                      <p class="text-xs text-muted-foreground mt-1 line-clamp-1">
                        {line.description}
                      </p>
                    </Show>
                  </div>
                </button>
            )}
          </For>
        </Show>
      </div>

      <Show when={props.selectedLineIds.length === 0}>
        <div class="bg-warning/10 border border-warning/50 rounded-md p-3">
          <p class="text-xs text-foreground">
            Please select at least one line to continue.
          </p>
        </div>
      </Show>
    </div>
  );
};
