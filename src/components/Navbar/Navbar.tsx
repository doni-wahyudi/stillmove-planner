import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useProfile } from '@/contexts/ProfileContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useLanguage } from '@/contexts/LanguageContext';
import {
  SunIcon,
  MoonIcon,
  ChevronDownIcon,
  SettingsIcon,
  LogOutIcon,
  UserIcon,
} from '@/components/Icons/Icons';
import './Navbar.css';

interface NavDef {
  path: string;
  labelKey: string;
  shortcut?: string;
}

const NAV_DEFS: NavDef[] = [
  { path: '/dashboard', labelKey: 'nav.dashboard', shortcut: 'D' },
  { path: '/weekly', labelKey: 'nav.weekly', shortcut: 'W' },
  { path: '/monthly', labelKey: 'nav.monthly', shortcut: 'M' },
  { path: '/annual', labelKey: 'nav.annual', shortcut: 'A' },
  { path: '/habits', labelKey: 'nav.habits', shortcut: 'H' },
  { path: '/action-plan', labelKey: 'nav.actionPlan' },
  { path: '/kanban', labelKey: 'nav.kanban', shortcut: 'K' },
  { path: '/events', labelKey: 'nav.events', shortcut: 'E' },
  { path: '/canvas', labelKey: 'nav.canvas', shortcut: 'C' },
  { path: '/pomodoro', labelKey: 'nav.pomodoro', shortcut: 'P' },
  { path: '/pantry', labelKey: 'nav.pantry', shortcut: 'F' },
];

export function Navbar() {
  const { signOut } = useAuth();
  const { profiles, activeProfile, switchProfile } = useProfile();
  const { theme, toggleTheme } = useTheme();
  const { language, toggleLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const userMenuBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (userDropdownOpen) {
          setUserDropdownOpen(false);
          userMenuBtnRef.current?.focus();
        }
        if (menuOpen) {
          setMenuOpen(false);
        }
        return;
      }

      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable ||
        document.querySelector('[role="dialog"]')
      ) {
        return;
      }

      const shortcutMap: Record<string, string> = {
        d: '/dashboard',
        w: '/weekly',
        m: '/monthly',
        a: '/annual',
        h: '/habits',
        k: '/kanban',
        e: '/events',
        c: '/canvas',
        p: '/pomodoro',
        f: '/pantry',
      };

      const path = shortcutMap[e.key.toLowerCase()];
      if (path && !e.ctrlKey && !e.altKey && !e.metaKey && !e.shiftKey) {
        navigate(path);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [navigate, userDropdownOpen, menuOpen]);

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/auth');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const getAvatarLetter = () => {
    if (activeProfile?.name) return activeProfile.name[0].toUpperCase();
    return null;
  };

  return (
    <header className="main-nav-wrapper">
      <nav className="main-nav" aria-label="Main navigation">
        <div className="nav-brand">
          <NavLink to="/dashboard" className="nav-brand-title">
            Stillmove Planner
          </NavLink>
        </div>

        <button
          type="button"
          className={`mobile-menu-toggle ${menuOpen ? 'active' : ''}`}
          aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <ul className={`nav-menu ${menuOpen ? 'open' : ''}`}>
          {NAV_DEFS.map((item) => {
            const label = t(item.labelKey);
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  title={item.shortcut ? `${label} (${item.shortcut})` : label}
                  onClick={() => setMenuOpen(false)}
                  className={({ isActive }) => (isActive ? 'active' : '')}
                >
                  {label}
                </NavLink>
              </li>
            );
          })}
        </ul>

        <div className="nav-right-cluster">
          <div className="nav-actions">
            <button
              type="button"
              className="nav-lang-btn"
              aria-label={t('nav.toggleLanguage')}
              title={t('nav.toggleLanguage')}
              onClick={toggleLanguage}
            >
              {language === 'en' ? 'ID' : 'EN'}
            </button>

            <button
              type="button"
              className="nav-icon-btn"
              aria-label={t('nav.toggleTheme')}
              title={t('nav.toggleTheme')}
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <SunIcon size={17} /> : <MoonIcon size={17} />}
            </button>
          </div>

          <div className="user-menu" ref={dropdownRef}>
            <button
              ref={userMenuBtnRef}
              type="button"
              className="user-menu-btn"
              aria-haspopup="menu"
              aria-expanded={userDropdownOpen}
              aria-label={t('nav.profileMenu')}
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
            >
              <span
                className="user-avatar"
                style={{
                  borderColor: activeProfile?.color || 'var(--accent-primary)',
                }}
              >
                {activeProfile?.avatar_data ? (
                  <img src={activeProfile.avatar_data} alt={activeProfile.name} className="avatar-img" />
                ) : activeProfile?.emoji ? (
                  <span aria-hidden="true">{activeProfile.emoji}</span>
                ) : getAvatarLetter() ? (
                  <span>{getAvatarLetter()}</span>
                ) : (
                  <UserIcon size={14} />
                )}
              </span>
              <span className="profile-name">
                {activeProfile?.name || 'Default'}
              </span>
              <ChevronDownIcon size={14} className="dropdown-arrow" />
            </button>

            {userDropdownOpen && (
              <div className="user-dropdown-menu" role="menu">
                <div className="user-dropdown-header">
                  <span className="current-profile-label">{t('nav.switchProfile')}</span>
                </div>

                <div className="profile-switch-list">
                  {profiles.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`profile-switch-item ${
                        p.id === activeProfile?.id ? 'active' : ''
                      }`}
                      role="menuitemradio"
                      aria-checked={p.id === activeProfile?.id}
                      onClick={() => {
                        switchProfile(p.id);
                        setUserDropdownOpen(false);
                      }}
                    >
                      <span
                        className="profile-dot"
                        style={{ backgroundColor: p.color || 'var(--accent-primary)' }}
                      />
                      <span className="profile-item-name">{p.name}</span>
                      {p.id === activeProfile?.id && (
                        <span className="active-checkmark" aria-hidden="true">✓</span>
                      )}
                    </button>
                  ))}
                </div>

                <div className="user-dropdown-divider" />

                <NavLink
                  to="/settings"
                  className="user-dropdown-item"
                  role="menuitem"
                  onClick={() => setUserDropdownOpen(false)}
                >
                  <SettingsIcon size={15} />
                  <span>{t('nav.settings')}</span>
                </NavLink>

                <button
                  type="button"
                  className="user-dropdown-item sign-out-btn"
                  role="menuitem"
                  onClick={handleSignOut}
                >
                  <LogOutIcon size={15} />
                  <span>{t('nav.signOut')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}

export default Navbar;
