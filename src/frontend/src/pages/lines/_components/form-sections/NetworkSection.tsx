import { type Component } from 'solid-js';
import type { LineCreate } from '~/types';
import { ISP_OPTIONS } from '~/pages/lines/line-form';
import { formCardClass, formCardTitleClass, inputClass, labelClass } from '~/components/ui/form-styles';
import { SelectMenu } from '~/components/ui/select-menu';

export interface NetworkSectionProps {
  formData: LineCreate;
  onUpdateField: (field: keyof LineCreate, value: string) => void;
}


export const NetworkSection: Component<NetworkSectionProps> = (props) => {
  return (
    <section class={formCardClass}>
      <h2 class={formCardTitleClass}>Network</h2>
      <div class="grid grid-cols-2 gap-x-12 gap-y-5 mb-5">
        <div>
          <label class={labelClass}>ISP</label>
          <SelectMenu
            ariaLabel="ISP"
            options={ISP_OPTIONS.map((isp) => ({ value: isp, label: isp }))}
            value={props.formData.isp}
            onChange={(v) => props.onUpdateField('isp', v)}
          />
        </div>
        <div>
          <label class={labelClass}>Description</label>
          <input
            type="text"
            class={inputClass}
            value={props.formData.description}
            onInput={(e) => props.onUpdateField('description', e.currentTarget.value)}
            placeholder="Main office connection"
          />
        </div>
      </div>
      <div class="grid grid-cols-2 gap-x-12 gap-y-5">
        <div>
          <label class={labelClass}>IP Address</label>
          <input
            type="text"
            class={inputClass + " font-mono"}
            value={props.formData.ipAddress}
            onInput={(e) => props.onUpdateField('ipAddress', e.currentTarget.value)}
            placeholder="192.168.1.1"
          />
        </div>
        <div>
          <label class={labelClass}>Gateway IP</label>
          <input
            type="text"
            class={inputClass + " font-mono"}
            value={props.formData.gatewayIp}
            onInput={(e) => props.onUpdateField('gatewayIp', e.currentTarget.value)}
            placeholder="192.168.1.254"
          />
        </div>
      </div>
    </section>
  );
};
