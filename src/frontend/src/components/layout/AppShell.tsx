import { type Component, type JSX } from 'solid-js';
import { Sidebar } from './Sidebar';
import { StatusBar } from './StatusBar';
import { FallbackAlert } from './FallbackAlert';
import { TopBar } from './TopBar';
import { Toaster } from '~/components/ui/toast';

interface AppShellProps {
  children: JSX.Element;
}

export const AppShell: Component<AppShellProps> = (props) => {
  return (
    <div class="flex h-screen w-screen flex-col overflow-hidden">
      <TopBar />
      <div class="flex flex-1 overflow-hidden">
        <Sidebar />
        <div class="flex flex-1 flex-col overflow-hidden">
          <main class="flex flex-1 flex-col overflow-hidden">
            <FallbackAlert />
            {props.children}
          </main>
          <StatusBar />
        </div>
      </div>
      <Toaster />
    </div>
  );
};
