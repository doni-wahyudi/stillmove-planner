import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import './Breadcrumb.css';

const ROUTE_LABEL_KEYS: Record<string, string> = {
  dashboard: 'nav.dashboard',
  weekly: 'weekly.title',
  monthly: 'monthly.title',
  annual: 'annual.title',
  habits: 'habits.title',
  'action-plan': 'actionPlan.title',
  kanban: 'kanban.title',
  events: 'events.suiteTitle',
  canvas: 'canvas.title',
  pomodoro: 'pomodoro.title',
  pantry: 'pantry.title',
  settings: 'settings.title',
};

export function Breadcrumb() {
  const location = useLocation();
  const { t } = useLanguage();
  const parts = location.pathname.split('/').filter(Boolean);

  if (parts.length === 0 || parts[0] === 'dashboard') return null;

  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <Link to="/dashboard">{t('nav.dashboard')}</Link>
      {parts.map((part, index) => {
        const path = `/${parts.slice(0, index + 1).join('/')}`;
        const labelKey = ROUTE_LABEL_KEYS[part];
        const label = labelKey ? t(labelKey) : part;
        const isLast = index === parts.length - 1;

        return (
          <span className="breadcrumb__segment" key={path}>
            <span className="breadcrumb__separator" aria-hidden="true">/</span>
            {isLast ? (
              <span aria-current="page" className="breadcrumb__current">{label}</span>
            ) : (
              <Link to={path}>{label}</Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export default Breadcrumb;
