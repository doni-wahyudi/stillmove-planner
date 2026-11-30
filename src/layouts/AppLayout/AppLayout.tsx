import { Outlet } from 'react-router-dom';
import { Navbar } from '@/components/Navbar/Navbar';
import { Breadcrumb } from '@/components/Breadcrumb/Breadcrumb';
import { BottomNav } from '@/components/BottomNav/BottomNav';
import { QuickAddFAB } from '@/components/QuickAddFAB/QuickAddFAB';
import { FloatingPomodoroPlayer } from '@/components/FloatingPomodoroPlayer/FloatingPomodoroPlayer';
import './AppLayout.css';

export function AppLayout() {
  return (
    <div id="app">
      <a href="#main-content" className="skip-to-main">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="main-content" tabIndex={-1}>
        <Breadcrumb />
        <div className="view-container">
          <Outlet />
        </div>
      </main>
      <FloatingPomodoroPlayer />
      <QuickAddFAB />
      <BottomNav />
    </div>
  );
}

export default AppLayout;
