import { type Component, lazy, createSignal, Show, onMount } from 'solid-js';
import { Router, Route } from '@solidjs/router';
import { AppShell } from '~/components/layout';
import { LoadingSkeleton } from '~/components/layout/LoadingSkeleton';
import { getSettingsStore } from '~/stores/SettingsStore';
import { QueryProvider } from '~/providers/QueryProvider';

// Lazy load pages
const Dashboard = lazy(() => import('~/pages/Dashboard').then(m => ({ default: m.Dashboard })));
const Lines = lazy(() => import('~/pages/Lines').then(m => ({ default: m.Lines })));
const LineFormPage = lazy(() => import('~/pages/lines/LineFormPage').then(m => ({ default: m.LineFormPage })));
const TaskFormPage = lazy(() => import('~/pages/tasks/TaskFormPage').then(m => ({ default: m.TaskFormPage })));
const Tasks = lazy(() => import('~/pages/Tasks').then(m => ({ default: m.Tasks })));
const QuotaResults = lazy(() => import('~/pages/QuotaResults').then(m => ({ default: m.QuotaResults })));
const SpeedResults = lazy(() => import('~/pages/SpeedResults').then(m => ({ default: m.SpeedResults })));
const Logs = lazy(() => import('~/pages/Logs').then(m => ({ default: m.Logs })));
// Email Settings - kept for SMTP configuration
const EmailSettings = lazy(() => import('~/pages/EmailSettings').then(m => ({ default: m.EmailSettings })));
const SmtpFormPage = lazy(() => import('~/pages/email/SmtpFormPage').then(m => ({ default: m.SmtpFormPage })));
const RecipientFormPage = lazy(() => import('~/pages/email/RecipientFormPage').then(m => ({ default: m.RecipientFormPage })));
const About = lazy(() => import('~/pages/About').then(m => ({ default: m.About })));

const App: Component = () => {
  const store = getSettingsStore();
  const [isReady, setIsReady] = createSignal(false);

  onMount(async () => {
    try {
      await store.load();
    } catch (e) {
      console.error('Failed to initialize settings:', e);
    } finally {
      setIsReady(true);
    }
  });

  return (
    <Show when={isReady()} fallback={<LoadingSkeleton />}>
      <QueryProvider>
        <Router root={(props) => <AppShell>{props.children}</AppShell>}>
          <Route path="/" component={Dashboard} />
          <Route path="/lines" component={Lines} />
          <Route path="/lines/new" component={LineFormPage} />
          <Route path="/lines/:id/edit" component={LineFormPage} />
          <Route path="/tasks" component={Tasks} />
          <Route path="/tasks/new" component={TaskFormPage} />
          <Route path="/tasks/:id/edit" component={TaskFormPage} />
          <Route path="/quota" component={QuotaResults} />
          <Route path="/speed" component={SpeedResults} />
          <Route path="/logs" component={Logs} />
          {/* Email Settings - SMTP configuration */}
          <Route path="/email-settings" component={EmailSettings} />
          <Route path="/email-settings/smtp/new" component={SmtpFormPage} />
          <Route path="/email-settings/smtp/:id/edit" component={SmtpFormPage} />
          <Route path="/email-settings/recipients/new" component={RecipientFormPage} />
          <Route path="/email-settings/recipients/:id/edit" component={RecipientFormPage} />
          <Route path="/about" component={About} />
        </Router>
      </QueryProvider>
    </Show>
  );
};

export default App;
