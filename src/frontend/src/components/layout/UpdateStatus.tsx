import { type Component, Match, Switch, createResource } from 'solid-js';
import { A } from '@solidjs/router';
import { getVersion } from '@tauri-apps/api/app';
import { ArrowUp, CheckCircle, Loader2 } from 'lucide-solid';
import { fetchNewerReleases } from '~/lib/releases';

/** Resolves true when a newer GitHub release exists; checked once per app launch. */
const checkUpdateAvailable = async (): Promise<boolean> =>
  (await fetchNewerReleases(await getVersion())).length > 0;

/**
 * Top bar update indicator: "Update available" links to the About page, where the
 * download/install flow lives; a failed check shows nothing rather than a false status.
 */
export const UpdateStatus: Component = () => {
  const [available] = createResource(checkUpdateAvailable);

  return (
    <Switch>
      <Match when={available.loading}>
        <span class="flex items-center gap-1.5 text-[12px] text-sidebar-foreground">
          <Loader2 class="h-3.5 w-3.5 animate-spin" strokeWidth={1.5} />
          Checking for updates
        </span>
      </Match>
      <Match when={available.error}>{null}</Match>
      <Match when={available() === true}>
        <A
          href="/about"
          class="flex items-center gap-1 rounded-md px-2 py-1 text-[12px] font-medium text-[#22c55e] transition-colors hover:bg-[color-mix(in_srgb,#22c55e_12%,transparent)]"
        >
          <ArrowUp class="h-3.5 w-3.5" strokeWidth={2} />
          Update available
        </A>
      </Match>
      <Match when={available() === false}>
        <span class="flex items-center gap-1.5 text-[12px] text-sidebar-foreground">
          <CheckCircle class="h-3.5 w-3.5" strokeWidth={1.5} />
          Up to date
        </span>
      </Match>
    </Switch>
  );
};
