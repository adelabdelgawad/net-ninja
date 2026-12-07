import type { Component } from 'solid-js';
import type { LineCreate } from '~/types';
import { formCardClass, formCardTitleClass, inputClass, labelClass } from '~/components/ui/form-styles';

export interface BasicInfoSectionProps {
  formData: LineCreate;
  onUpdateField: (field: keyof LineCreate, value: string) => void;
}


export const BasicInfoSection: Component<BasicInfoSectionProps> = (props) => {
  return (
    <section class={formCardClass}>
      <h2 class={formCardTitleClass}>Line information</h2>
      <div class="grid grid-cols-2 gap-x-12 gap-y-5">
        <div>
          <label class={labelClass}>
            Name <span class="text-destructive">*</span>
          </label>
          <input
            type="text"
            class={inputClass}
            value={props.formData.name}
            onInput={(e) => props.onUpdateField('name', e.currentTarget.value)}
            placeholder="Office Main"
          />
        </div>
        <div>
          <label class={labelClass}>
            Line Number <span class="text-destructive">*</span>
          </label>
          <input
            type="text"
            class={inputClass}
            value={props.formData.lineNumber}
            onInput={(e) => props.onUpdateField('lineNumber', e.currentTarget.value)}
            placeholder="01234567890"
          />
        </div>
      </div>
    </section>
  );
};
