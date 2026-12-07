import type { Component } from 'solid-js';
import type { LineCreate } from '~/types';
import { formCardClass, formCardTitleClass, inputClass, labelClass } from '~/components/ui/form-styles';

export interface CredentialsSectionProps {
  formData: LineCreate;
  onUpdateField: (field: keyof LineCreate, value: string) => void;
}


export const CredentialsSection: Component<CredentialsSectionProps> = (props) => {
  return (
    <section class={formCardClass}>
      <h2 class={formCardTitleClass}>Portal credentials</h2>
      <div>
        <div class="grid grid-cols-2 gap-x-12 gap-y-5">
          <div>
            <label class={labelClass}>Username</label>
            <input
              type="text"
              class={inputClass + " bg-secondary"}
              value={props.formData.portalUsername}
              onInput={(e) => props.onUpdateField('portalUsername', e.currentTarget.value)}
              placeholder="username"
            />
          </div>
          <div>
            <label class={labelClass}>Password</label>
            <input
              type="text"
              class={inputClass + " bg-secondary"}
              value={props.formData.portalPassword}
              onInput={(e) => props.onUpdateField('portalPassword', e.currentTarget.value)}
              placeholder="password"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
