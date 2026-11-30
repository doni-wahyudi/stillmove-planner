import { useEffect, useRef, useState, type ComponentType } from 'react';
import { NavLink } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  HomeIcon,
  CalendarWeekIcon,
  CalendarMonthIcon,
  TargetIcon,
  CheckCircleIcon,
  ListChecksIcon,
  KanbanIcon,
  CalendarEventIcon,
  PenToolIcon,
  TimerIcon,
  PackageIcon,
  SettingsIcon,
  MenuGridIcon,
  CloseIcon,
} from '@/components/Icons/Icons';
import './BottomNav.css';

interface NavDef {
  path: string;
  Icon: ComponentType<{ size?: number }>;
  labelKey: string;
}

const PRIMARY_DEFS: NavDef[] = [
  { path: '/dashboard', Icon: HomeIcon, labelKey: 'nav.home' },
  { path: '/weekly', Icon: CalendarWeekIcon, labelKey: 'nav.weekly' },
  { path: '/habits', Icon: CheckCircleIcon, labelKey: 'nav.habits' },
  { path: '/kanban', Icon: KanbanIcon, labelKey: 'nav.kanban' },
  { path: '/pomodoro', Icon: TimerIcon, labelKey: 'nav.pomodoro' },
];

const ALL_DEFS: NavDef[] = [
  { path: '/dashboard', Icon: HomeIcon, labelKey: 'nav.dashboard' },
  { path: '/weekly', Icon: CalendarWeekIcon, labelKey: 'weekly.title' },
  { path: '/monthly', Icon: CalendarMonthIcon, labelKey: 'monthly.title' },
  { path: '/habits', Icon: CheckCircleIcon, labelKey: 'habits.title' },
  { path: '/pantry', Icon: PackageIcon, labelKey: 'nav.pantry' },
  { path: '/annual', Icon: TargetIcon, labelKey: 'annual.title' },
  { path: '/action-plan', Icon: ListChecksIcon, labelKey: 'nav.actionPlan' },
  { path: '/kanban', Icon: KanbanIcon, labelKey: 'kanban.title' },
  { path: '/events', Icon: CalendarEventIcon, labelKey: 'events.suiteTitle' },
  { path: '/canvas', Icon: PenToolIcon, labelKey: 'canvas.title' },
  { path: '/pomodoro', Icon: TimerIcon, labelKey: 'pomodoro.title' },
  { path: '/settings', Icon: SettingsIcon, labelKey: 'settings.title' },
];

export function BottomNav() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { language, t } = useLanguage();
  const moreBtnRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!drawerOpen) return;
    sheetRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        moreBtnRef.current?.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  const closeDrawer = () => {
    setDrawerOpen(false);
    moreBtnRef.current?.focus();
  };

  return (
    <>
      <nav
        className="bottom-nav"
        aria-label="Mobile navigation"
      >
        {PRIMARY_DEFS.map((item) => {
          const label = t(item.labelKey);
          const Icon = item.Icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `bottom-nav-item ${isActive ? 'active' : ''}`
              }
              aria-label={label}
              onClick={() => setDrawerOpen(false)}
            >
              <span className="bottom-nav-icon">
                <Icon size={19} />
              </span>
              <span className="bottom-nav-label">{label}</span>
            </NavLink>
          );
        })}

        <button
          ref={moreBtnRef}
          type="button"
          className={`bottom-nav-item bottom-nav-more-btn ${drawerOpen ? 'active' : ''}`}
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-label="Open all planner spaces"
          aria-expanded={drawerOpen}
        >
          <span className="bottom-nav-icon">
            {drawerOpen ? <CloseIcon size={19} /> : <MenuGridIcon size={19} />}
          </span>
          <span className="bottom-nav-label">{t('nav.more')}</span>
        </button>
      </nav>

      {drawerOpen && (
        <div
          className="bottom-drawer-backdrop"
          onClick={closeDrawer}
        >
          <div
            ref={sheetRef}
            className="bottom-drawer-sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={language === 'id' ? 'Semua Ruang Perencana' : 'All Planner Spaces'}
            tabIndex={-1}
          >
            <div className="bottom-drawer-handle" />
            <div className="bottom-drawer-header">
              <h3>{language === 'id' ? 'Semua Ruang Perencana' : 'All Planner Spaces'}</h3>
              <button
                type="button"
                className="bottom-drawer-close"
                onClick={closeDrawer}
                aria-label="Close navigation sheet"
              >
                <CloseIcon size={18} />
              </button>
            </div>

            <div className="bottom-drawer-grid">
              {ALL_DEFS.map((item) => {
                const label = t(item.labelKey);
                const Icon = item.Icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) =>
                      `bottom-drawer-item ${isActive ? 'active' : ''}`
                    }
                    onClick={() => setDrawerOpen(false)}
                  >
                    <span className="drawer-item-icon">
                      <Icon size={18} />
                    </span>
                    <span className="drawer-item-label">{label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default BottomNav;
