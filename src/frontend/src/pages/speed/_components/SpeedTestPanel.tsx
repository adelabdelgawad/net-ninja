import { type Component, type JSX, Show, createSignal } from 'solid-js';
import { ArrowDownCircle, ArrowUpCircle, Globe, Server, Wifi } from 'lucide-solid';
import { useRunLineSpeedTestMutation } from '~/api/queries';
import { showToast } from '~/components/ui/toast';
import { formatShortDateTime } from '~/lib/date';
import { cn } from '~/lib/utils';
import type { Line, SpeedTestResult } from '~/types';

interface SpeedTestPanelProps {
  line: Line;
  /** Latest stored result for this line, if any. */
  latest: SpeedTestResult | undefined;
}

const speed = (value: number | null | undefined) => (value != null ? value.toFixed(2) : '--');

/**
 * Speedtest-style panel for one line: a GO ring that runs a real test on this line,
 * big download/upload figures, ping, and the line / IP / server it ran against.
 */
export const SpeedTestPanel: Component<SpeedTestPanelProps> = (props) => {
  const runTest = useRunLineSpeedTestMutation();
  const [running, setRunning] = createSignal(false);
  const r = () => props.latest;
  const failed = () => r()?.status === 'failed';

  const go = async () => {
    setRunning(true);
    try {
      const result = await runTest.mutateAsync(props.line.id);
      showToast({
        title: `${props.line.name}: speed test done`,
        description: `${speed(result.downloadSpeed)} Mbps down, ${speed(result.uploadSpeed)} Mbps up`,
        variant: 'success',
        duration: 4000,
      });
    } catch (e) {
      showToast({
        title: `${props.line.name}: speed test failed`,
        description: e instanceof Error ? e.message : String(e),
        variant: 'destructive',
        duration: 6000,
      });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div class="surface flex flex-col gap-6 px-8 py-6">
      <div class="flex items-center gap-10">
        <GoButton running={running()} onClick={go} />

        <div class="flex flex-1 flex-col gap-3">
          <div class="grid grid-cols-2 gap-8">
            <Figure
              icon={<ArrowDownCircle class="h-5 w-5 text-success" strokeWidth={1.75} />}
              label="DOWNLOAD"
              value={running() ? '…' : failed() ? '0.00' : speed(r()?.downloadSpeed)}
            />
            <Figure
              icon={<ArrowUpCircle class="h-5 w-5 text-brand" strokeWidth={1.75} />}
              label="UPLOAD"
              value={running() ? '…' : failed() ? '0.00' : speed(r()?.uploadSpeed)}
            />
          </div>
          <div class="flex items-baseline gap-2 text-[15px]">
            <span class="text-muted-foreground">Ping ms</span>
            <span class="text-foreground tabular-nums">{running() ? '…' : speed(r()?.ping)}</span>
          </div>
          <Show when={failed() && !running()}>
            <p class="text-[13px] text-destructive">Last test failed: {r()?.errorMessage ?? 'unknown error'}</p>
          </Show>
        </div>
      </div>

      <div class="grid grid-cols-3 gap-6 border-t border-border pt-4">
        <InfoRow icon={<Wifi class="h-4 w-4" />} title={props.line.name} detail={props.line.isp ?? props.line.lineNumber} />
        <InfoRow icon={<Globe class="h-4 w-4" />} title="Public IP" detail={r()?.publicIp ?? props.line.ipAddress ?? '--'} />
        <InfoRow
          icon={<Server class="h-4 w-4" />}
          title={r()?.serverName ?? 'Test server'}
          detail={r()?.serverLocation ?? (r() ? '--' : 'Not tested yet')}
        />
      </div>

      <Show when={r() && !running()}>
        <p class="-mt-3 text-[12px] text-muted-foreground">Tested {formatShortDateTime(r()!.createdAt)}</p>
      </Show>
    </div>
  );
};

/**
 * Round GO button. Idle: two brand ripples pulse outward and it lifts on hover and dips on press.
 * Running: the gradient ring turns into a spinning arc and the label breathes.
 */
const GoButton: Component<{ running: boolean; onClick: () => void }> = (props) => (
  <button
    type="button"
    aria-label={props.running ? 'Speed test running' : 'Start speed test'}
    disabled={props.running}
    onClick={props.onClick}
    class={cn(
      'group relative flex h-36 w-36 shrink-0 items-center justify-center rounded-full transition-transform duration-200',
      'hover:scale-[1.04] active:scale-95 disabled:cursor-wait disabled:hover:scale-100',
      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
    )}
  >
    <Show when={!props.running}>
      <span aria-hidden="true" class="go-ripple pointer-events-none absolute inset-0 rounded-full border-2 border-brand" />
      <span aria-hidden="true" class="go-ripple go-ripple-late pointer-events-none absolute inset-0 rounded-full border-2 border-brand-2" />
    </Show>
    <span
      aria-hidden="true"
      class={cn(
        'absolute inset-0 rounded-full p-[3px] transition-shadow duration-300',
        'group-hover:shadow-[0_0_24px_color-mix(in_srgb,var(--brand-2)_45%,transparent)]',
        props.running
          ? 'go-spin [background:conic-gradient(from_0deg,transparent_0deg,var(--brand)_200deg,var(--brand-2)_360deg)]'
          : '[background:conic-gradient(var(--brand),var(--brand-2),var(--brand))]'
      )}
    >
      <span class="block h-full w-full rounded-full bg-card" />
    </span>
    <span class={cn('relative text-[30px] tracking-wide text-foreground', props.running && 'go-breathe')}>
      {props.running ? <span class="text-[15px] text-muted-foreground">Testing…</span> : 'GO'}
    </span>
  </button>
);

const Figure: Component<{ icon: JSX.Element; label: string; value: string }> = (props) => (
  <div>
    <div class="flex items-center gap-1.5 text-[15px]">
      {props.icon}
      <span class="text-foreground">{props.label}</span>
      <span class="text-muted-foreground">Mbps</span>
    </div>
    <div class="mt-1 text-[56px] font-light leading-none text-foreground tabular-nums">{props.value}</div>
  </div>
);

const InfoRow: Component<{ icon: JSX.Element; title: string; detail: string }> = (props) => (
  <div class="flex items-center gap-3">
    <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground">
      {props.icon}
    </span>
    <div class="min-w-0">
      <div class="truncate text-[14px] text-foreground">{props.title}</div>
      <div class="truncate text-[13px] text-muted-foreground">{props.detail}</div>
    </div>
  </div>
);
