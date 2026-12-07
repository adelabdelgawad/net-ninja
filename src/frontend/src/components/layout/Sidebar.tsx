import { type Component, For, Show } from 'solid-js';
import { A, useLocation } from '@solidjs/router';
import { cn } from '~/lib/utils';
import { sidebarStore } from '~/stores/SidebarStore';
import {
  LayoutDashboard,
  Globe,
  ListTodo,
  Gauge,
  Zap,
  FileText,
  Mail,
  Info,
} from 'lucide-solid';

interface NavItem {
  path: string;
  icon: Component<{ class?: string; strokeWidth?: number }>;
  label: string;
  /** Background class for a colored circle badge; plain outline icon when absent. */
  badgeColor?: string;
  /** Optional count badge (e.g. active tasks, unread alerts). */
  badge?: number;
}

/** Groups render top to bottom, separated by a thin divider (no titles). */
const navGroups: NavItem[][] = [
  [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard', badgeColor: 'bg-[#6E2585]' },
    { path: '/lines', icon: Globe, label: 'Lines', badgeColor: 'bg-[#D6037A]' },
    { path: '/tasks', icon: ListTodo, label: 'Tasks', badgeColor: 'bg-[#14b8a6]' },
  ],
  [
    { path: '/quota', icon: Gauge, label: 'Usage', badgeColor: 'bg-[#f59e0b]' },
    { path: '/speed', icon: Zap, label: 'Speed test results', badgeColor: 'bg-[#22c55e]' },
    { path: '/logs', icon: FileText, label: 'Logs', badgeColor: 'bg-[#3b82f6]' },
  ],
];

const footerItems: NavItem[] = [
  { path: '/email-settings', icon: Mail, label: 'Email settings', badgeColor: 'bg-[#ef4444]' },
  { path: '/about', icon: Info, label: 'About', badgeColor: 'bg-[#64748b]' },
];

/** Theme-aware neutral tints, so the active tile stays subtle in light and dark. */
const ACTIVE_TILE = 'bg-[color-mix(in_srgb,var(--foreground)_12%,transparent)] text-foreground';
const HOVER_TILE =
  'hover:bg-[color-mix(in_srgb,var(--foreground)_6%,transparent)] hover:text-foreground';

const Divider: Component = () => <div class="mx-3 my-2 h-px bg-sidebar-border" />;

/**
 * Navigation rail (desktop-trading-app style): icon-only when collapsed, icon plus label
 * when expanded (toggled from the top bar), rounded tile for the active route.
 */
export const Sidebar: Component = () => {
  const location = useLocation();

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  const renderItem = (item: NavItem) => (
    <A
      href={item.path}
      title={sidebarStore.expanded() ? undefined : item.label}
      aria-label={item.label}
      aria-current={isActive(item.path) ? 'page' : undefined}
      class={cn(
        'sidebar-item flex h-10 items-center rounded-[10px] transition-colors',
        sidebarStore.expanded()
          ? cn('mx-2 gap-3', item.badgeColor ? 'px-1.5' : 'px-2.5')
          : 'mx-auto w-10 justify-center',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
        isActive(item.path) ? ACTIVE_TILE : cn('text-sidebar-foreground', HOVER_TILE)
      )}
    >
      <Show
        when={item.badgeColor}
        fallback={<item.icon class="h-5 w-5 shrink-0" strokeWidth={1.5} />}
      >
        <span
          class={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full', item.badgeColor)}
        >
          <item.icon class="h-4 w-4 text-white" strokeWidth={2} />
        </span>
      </Show>
      <Show when={sidebarStore.expanded()}>
        <span class="truncate text-[13px]">{item.label}</span>
      </Show>
      <Show when={item.badge}>
        <span class="absolute right-1 top-1 h-2 w-2 rounded-full bg-warning" />
      </Show>
    </A>
  );

  return (
    <nav
      aria-label="Main navigation"
      class={cn(
        'sidebar-nav flex h-full shrink-0 flex-col bg-sidebar py-3 transition-[width] duration-200',
        sidebarStore.widthClass()
      )}
    >
      <div class="flex w-full flex-1 flex-col gap-1.5 overflow-y-auto overflow-x-hidden">
        <For each={navGroups}>
          {(group, index) => (
            <>
              <Show when={index() > 0}>
                <Divider />
              </Show>
              <For each={group}>{(item) => renderItem(item)}</For>
            </>
          )}
        </For>
      </div>

      <div class="flex w-full flex-col gap-1.5">
        <Divider />
        <For each={footerItems}>{(item) => renderItem(item)}</For>
      </div>
    </nav>
  );
};
