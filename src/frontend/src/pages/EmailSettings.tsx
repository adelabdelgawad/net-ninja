import { type Component, Show, createResource } from 'solid-js';
import { useSearchParams } from '@solidjs/router';
import { emailsApi, smtpConfigsApi } from '~/api/client';
import { Page, PageHeader } from '~/components/layout/Page';
import { SegmentedTabs } from '~/components/ui/segmented-tabs';
import { RecipientsTab } from './email/RecipientsTab';
import { SmtpTab } from './email/SmtpTab';
import type { EmailTab } from './email/email-form';

type EmailStatus = 'ready' | 'no-default' | 'no-recipients' | 'not-configured';

const STATUS_VIEW: Record<EmailStatus, { label: string; text: string; dot: string }> = {
  ready: { label: 'Email: ready', text: 'text-success', dot: 'bg-success' },
  'no-default': { label: 'No default server', text: 'text-warning', dot: 'bg-warning' },
  'no-recipients': { label: 'No active recipients', text: 'text-warning', dot: 'bg-warning' },
  'not-configured': { label: 'Not configured', text: 'text-destructive', dot: 'bg-destructive' },
};

/** Email settings page: SMTP servers and recipients as card lists; the tab lives in ?tab= so Back from a form returns to it. */
export const EmailSettings: Component = () => {
  const [search, setSearch] = useSearchParams<{ tab?: string }>();
  const [configs, { refetch: refetchSmtp }] = createResource(() => smtpConfigsApi.list());
  const [emails, { refetch: refetchEmails }] = createResource(() => emailsApi.list());
  const tab = (): EmailTab => (search.tab === 'recipients' ? 'recipients' : 'smtp');

  const status = (): EmailStatus => {
    const c = configs();
    const r = emails();
    if (!c || c.length === 0) return 'not-configured';
    if (!c.some((x) => x.isDefault)) return 'no-default';
    if (!r || !r.some((x) => x.isActive)) return 'no-recipients';
    return 'ready';
  };
  const view = () => STATUS_VIEW[status()];
  const refetch = () => {
    refetchSmtp();
    refetchEmails();
  };

  return (
    <Page>
      <section class="surface flex flex-col gap-5 px-8 py-6">
        <PageHeader
          title="Email settings"
          subtitle="Mail servers and recipients for notifications and reports"
          actions={
            <div class="flex items-center gap-2">
              <span class={`h-2 w-2 shrink-0 rounded-full ${view().dot}`} />
              <span class={`text-[14px] ${view().text}`}>{view().label}</span>
            </div>
          }
        />
        <SegmentedTabs
          ariaLabel="Email settings"
          value={tab()}
          onChange={(key) => setSearch({ tab: key })}
          items={[
            { key: 'smtp', label: 'SMTP servers' },
            { key: 'recipients', label: 'Recipients' },
          ]}
        />
        <Show when={tab() === 'smtp'} fallback={<RecipientsTab emails={emails} refetch={refetch} />}>
          <SmtpTab configs={configs} refetch={refetch} />
        </Show>
      </section>
    </Page>
  );
};
