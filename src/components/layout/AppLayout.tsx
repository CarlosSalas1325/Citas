import { useState } from 'react';
import { Outlet } from 'react-router';
import { Sidebar } from './Sidebar';
import { TrialBanner } from './TrialBanner';

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen">
      <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen((v) => !v)} />
      <main className="flex-1 overflow-auto bg-muted/30 pt-14 md:pt-0">
        <div className="p-4 sm:p-6">
          <TrialBanner />
          <Outlet />
        </div>
      </main>
    </div>
  );
}
