import { type Component, Show, createUniqueId } from 'solid-js';

interface UsageGaugeProps {
  /** GB left in the bundle. */
  remaining: number | null;
  /** GB consumed. */
  used: number | null;
  /** Fallback when remaining/used are missing: percent of the quota consumed. */
  usagePercentage: number | null;
  /**
   * `icon` (dashboard): Home Internet mark inside the arc, "2,997 Remaining" below it.
   * `value` (usage details): "2,997.74 Remaining" inside the arc, "2.26 Used" below it.
   */
  layout?: 'icon' | 'value';
}

const SIZE = 220;
const STROKE = 13;
const RADIUS = (SIZE - STROKE) / 2;
const ARC = 2 * Math.PI * RADIUS * 0.75; // 270°, open at the bottom like MyWE
const CENTER = SIZE / 2;
/** The arc ends sit 45° below the horizontal on both sides. */
const ARC_END_X = RADIUS * Math.SQRT1_2;
const ARC_END_Y = CENTER + RADIUS * Math.SQRT1_2;
/** Drawn as a path (bottom-left, over the top, to bottom-right) so the left→right gradient is not rotated. */
const ARC_PATH = `M ${CENTER - ARC_END_X} ${ARC_END_Y} A ${RADIUS} ${RADIUS} 0 1 1 ${CENTER + ARC_END_X} ${ARC_END_Y}`;

const formatAmount = (value: number, decimals: number) =>
  value.toLocaleString('en-US', { maximumFractionDigits: decimals });

/** Share of the quota still available, 0..1, or null when nothing is known. */
const remainingShare = (p: UsageGaugeProps): number | null => {
  if (p.remaining != null && p.used != null && p.remaining + p.used > 0) {
    return p.remaining / (p.remaining + p.used);
  }
  if (p.usagePercentage != null) return 1 - Math.min(Math.max(p.usagePercentage, 0), 100) / 100;
  return null;
};

/** MyWE "Home Internet" mark: roof line over a filled house with a white Wi-Fi symbol. */
const HomeInternetIcon: Component = () => (
  <svg width="52" height="47" viewBox="0 0 46 42" aria-hidden="true" class="text-brand">
    <path d="M3 19 L23 3 L43 19" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" />
    <path d="M10 20 L23 10 L36 20 V41 H10 Z" fill="currentColor" />
    <path d="M15.5 26.5 a10.5 10.5 0 0 1 15 0" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" />
    <path d="M18.6 30 a6 6 0 0 1 8.8 0" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" />
    <circle cx="23" cy="34" r="1.9" fill="white" />
  </svg>
);

const remainingText = (p: UsageGaugeProps, decimals: number) =>
  p.remaining != null ? formatAmount(p.remaining, decimals) : '--';
const usedText = (p: UsageGaugeProps, decimals: number) =>
  p.used != null ? `${formatAmount(p.used, decimals)} Used` : 'Not checked yet';

/** Dashboard layout: icon and service name inside the arc, remaining/used just below the arc ends. */
const IconLabels: Component<UsageGaugeProps> = (props) => (
  <>
    <div class="absolute inset-x-0 flex flex-col items-center" style={{ top: `${CENTER - 70}px` }}>
      <HomeInternetIcon />
      <span class="mt-2 text-[20px] leading-tight text-foreground">Home Internet</span>
    </div>
    {/* Remaining is wider than the gap between the arc ends, so it sits just below them */}
    <div class="absolute inset-x-0 text-center" style={{ top: `${ARC_END_Y + STROKE / 2 + 2}px` }}>
      <div class="flex items-baseline justify-center gap-1.5 whitespace-nowrap">
        <span class="text-[30px] leading-none text-brand tabular-nums">{remainingText(props, 0)}</span>
        <span class="text-[16px] text-brand">Remaining</span>
      </div>
      <div class="mt-2 text-[16px] text-foreground tabular-nums">{usedText(props, 0)}</div>
    </div>
  </>
);

/** Usage-details layout: remaining amount centred inside the arc, used below it. */
const ValueLabels: Component<UsageGaugeProps> = (props) => (
  <>
    <div class="absolute inset-x-0 flex flex-col items-center" style={{ top: `${CENTER - 30}px` }}>
      <span class="text-[34px] leading-none text-brand tabular-nums">{remainingText(props, 2)}</span>
      <span class="mt-1 text-[18px] text-brand">Remaining</span>
    </div>
    <div class="absolute inset-x-0 text-center" style={{ top: `${ARC_END_Y + STROKE / 2 + 6}px` }}>
      <span class="text-[18px] text-foreground tabular-nums">{usedText(props, 2)}</span>
    </div>
  </>
);

/** MyWE-style usage gauge: purple → magenta arc of what is left, "2,997 Remaining / 2 Used" below (GB). */
export const UsageGauge: Component<UsageGaugeProps> = (props) => {
  const gradientId = `usage-gauge-${createUniqueId()}`;
  const share = () => remainingShare(props);
  const arc = { d: ARC_PATH, fill: 'none', 'stroke-width': STROKE };

  return (
    <div class="relative mx-auto" style={{ width: `${SIZE}px`, height: `${ARC_END_Y + STROKE / 2 + (props.layout === 'value' ? 36 : 66)}px` }}>
      <svg width={SIZE} height={SIZE} viewBox={`0 0 ${SIZE} ${SIZE}`} aria-hidden="true" class="absolute left-0 top-0">
        <defs>
          <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={SIZE} y2="0">
            <stop offset="0%" style={{ 'stop-color': 'var(--brand)' }} />
            <stop offset="100%" style={{ 'stop-color': 'var(--brand-2)' }} />
          </linearGradient>
        </defs>
        <path {...arc} stroke="var(--border)" />
        <Show when={share() != null && share()! > 0}>
          <path
            {...arc}
            stroke={`url(#${gradientId})`}
            stroke-dasharray={`${ARC * share()!} ${ARC}`}
            style={{ transition: 'stroke-dasharray 600ms ease' }}
          />
        </Show>
      </svg>

      <Show when={(props.layout ?? 'icon') === 'icon'} fallback={<ValueLabels {...props} />}>
        <IconLabels {...props} />
      </Show>
    </div>
  );
};
