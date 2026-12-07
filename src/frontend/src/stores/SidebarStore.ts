// Sidebar expanded/collapsed state, shared by the top bar toggle and the sidebar.

import { createRoot, createSignal } from 'solid-js';

const STORAGE_KEY = 'netninja.sidebar.expanded';

/** Sidebar width per state; the top bar's window-controls cell matches it. */
const SIDEBAR_WIDTH = { collapsed: 'w-[60px]', expanded: 'w-[200px]' } as const;

const readInitial = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

const store = createRoot(() => {
  const [expanded, setExpanded] = createSignal(readInitial());

  const toggle = () => {
    const next = !expanded();
    setExpanded(next);
    try {
      localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
    } catch {
      /* localStorage unavailable — keep the in-memory state */
    }
  };

  const widthClass = () => (expanded() ? SIDEBAR_WIDTH.expanded : SIDEBAR_WIDTH.collapsed);

  return { expanded, toggle, widthClass };
});

export const sidebarStore = store;
