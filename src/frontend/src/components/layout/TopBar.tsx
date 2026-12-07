import { type Component } from 'solid-js';
import { ChevronLeft, ChevronRight, Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-solid';
import { cn } from '~/lib/utils';
import { getSettingsStore } from '~/stores/SettingsStore';
import { sidebarStore } from '~/stores/SidebarStore';
import { UpdateStatus } from './UpdateStatus';
import { WindowControls } from './WindowControls';

const NAV_BUTTON =
  'flex h-7 w-7 items-center justify-center rounded-md text-sidebar-foreground transition-colors ' +
  'hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] hover:text-foreground ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring';

/**
 * Full-width custom title bar for the undecorated window: window buttons above the
 * sidebar (split off by a divider aligned with the sidebar edge), sidebar toggle,
 * history navigation, a drag area (double-click maximizes), update status and theme toggle.
 */
export const TopBar: Component = () => {
  const settings = getSettingsStore();
  const toggleLabel = () => (sidebarStore.expanded() ? 'Collapse sidebar' : 'Expand sidebar');
  const themeLabel = () =>
    settings.themeMode() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  return (
    <header
      data-tauri-drag-region
      class="flex h-10 shrink-0 items-center border-b border-sidebar-border bg-sidebar"
    >
      <div
        data-tauri-drag-region
        class={cn(
          'flex h-full shrink-0 items-center border-r border-sidebar-border pl-[6px] transition-[width] duration-200',
          sidebarStore.widthClass()
        )}
      >
        <WindowControls />
      </div>
      <div class="flex items-center gap-1 pl-2">
        <button
          type="button"
          aria-label={toggleLabel()}
          aria-expanded={sidebarStore.expanded()}
          title={toggleLabel()}
          class={NAV_BUTTON}
          onClick={sidebarStore.toggle}
        >
          {sidebarStore.expanded() ? (
            <PanelLeftClose class="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <PanelLeftOpen class="h-4 w-4" strokeWidth={1.5} />
          )}
        </button>
        <button type="button" aria-label="Back" title="Back" class={NAV_BUTTON} onClick={() => history.back()}>
          <ChevronLeft class="h-4 w-4" strokeWidth={1.5} />
        </button>
        <button
          type="button"
          aria-label="Forward"
          title="Forward"
          class={NAV_BUTTON}
          onClick={() => history.forward()}
        >
          <ChevronRight class="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>
      <div data-tauri-drag-region class="h-full flex-1" />
      <div class="flex items-center gap-2 pr-3">
        <UpdateStatus />
        <button
          type="button"
          aria-label={themeLabel()}
          title={themeLabel()}
          class={NAV_BUTTON}
          onClick={settings.toggleTheme}
        >
          {settings.themeMode() === 'dark' ? (
            <Sun class="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <Moon class="h-4 w-4" strokeWidth={1.5} />
          )}
        </button>
      </div>
    </header>
  );
};
