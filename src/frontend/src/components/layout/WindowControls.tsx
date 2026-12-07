import { type Component, For } from 'solid-js';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { Minus, Plus, X } from 'lucide-solid';

interface WindowButton {
  label: string;
  color: string;
  icon: Component<{ class?: string }>;
  action: () => Promise<void>;
}

// Resolved per click: getCurrentWindow() throws outside the Tauri runtime (plain `vite` dev).
const buttons: WindowButton[] = [
  { label: 'Close', color: 'bg-[#ff5f57]', icon: X, action: () => getCurrentWindow().close() },
  { label: 'Minimize', color: 'bg-[#febc2e]', icon: Minus, action: () => getCurrentWindow().minimize() },
  {
    label: 'Maximize',
    color: 'bg-[#28c840]',
    icon: Plus,
    action: () => getCurrentWindow().toggleMaximize(),
  },
];

/** Traffic-light window buttons for the undecorated window; glyphs appear on hover. */
export const WindowControls: Component = () => (
  <div class="group flex items-center gap-[6px]">
    <For each={buttons}>
      {(button) => (
        <button
          type="button"
          aria-label={button.label}
          title={button.label}
          onClick={() => void button.action().catch(console.error)}
          class={`flex h-3 w-3 items-center justify-center rounded-full ${button.color} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring`}
        >
          <button.icon class="h-2 w-2 stroke-[3] text-black/60 opacity-0 transition-opacity group-hover:opacity-100" />
        </button>
      )}
    </For>
  </div>
);
