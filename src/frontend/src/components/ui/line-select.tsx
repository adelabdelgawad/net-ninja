import type { Component } from 'solid-js';
import { SelectMenu, selectBrandTrigger } from '~/components/ui/select-menu';

interface LineSelectProps {
  lines: { id: number; name: string }[];
  value: number | null;
  onChange: (lineId: number | null) => void;
}

const ALL = 'all';

/** "All lines" picker used in page headers (Usage, Speed test, Logs). */
export const LineSelect: Component<LineSelectProps> = (props) => (
  <SelectMenu
    ariaLabel="Line"
    class={`w-[240px] ${selectBrandTrigger}`}
    options={[{ value: ALL, label: 'All lines' }, ...props.lines.map((l) => ({ value: String(l.id), label: l.name }))]}
    value={props.value == null ? ALL : String(props.value)}
    onChange={(v) => props.onChange(v === ALL ? null : Number(v))}
  />
);
