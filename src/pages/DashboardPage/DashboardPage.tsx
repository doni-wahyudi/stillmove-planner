import { useCallback, useEffect, useMemo, useState, type ComponentType } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import dataService from '@/services/DataService';
import { useProfile } from '@/contexts/ProfileContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useToast } from '@/components/Toast/Toast';
import { Modal } from '@/components/Modal/Modal';
import {
  RefreshIcon,
  SlidersIcon,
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
} from '@/components/Icons/Icons';
import {
  DAY_ZONES,
  type DayZone,
  formatTimeShort,
  getCurrentDayZone,
  getDualStatus,
  getMemberCompletionMap,
  isScheduledForDate,
} from '@/utils/routineHelpers';
import './DashboardPage.css';

type WidgetId = 'routine' | 'today' | 'goals' | 'kanban' | 'actions' | 'calendar' | 'challenges' | 'stats';

const SETTINGS_KEY = 'stillmove_dashboard_widgets';
const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const weekStart = () => {
  const date = new Date();
  date.setDate(date.getDate() - date.getDay());
  return dateKey(date);
};

const MODULE_SHORTCUTS: { path: string; Icon: ComponentType<{ size?: number }>; labelKey: string }[] = [
  { path: '/weekly', Icon: CalendarWeekIcon, labelKey: 'nav.weekly' },
  { path: '/monthly', Icon: CalendarMonthIcon, labelKey: 'nav.monthly' },
  { path: '/annual', Icon: TargetIcon, labelKey: 'nav.annual' },
  { path: '/habits', Icon: CheckCircleIcon, labelKey: 'nav.habits' },
  { path: '/action-plan', Icon: ListChecksIcon, labelKey: 'nav.actionPlan' },
  { path: '/kanban', Icon: KanbanIcon, labelKey: 'nav.kanban' },
  { path: '/events', Icon: CalendarEventIcon, labelKey: 'nav.events' },
  { path: '/canvas', Icon: PenToolIcon, labelKey: 'nav.canvas' },
  { path: '/pomodoro', Icon: TimerIcon, labelKey: 'nav.pomodoro' },
  { path: '/pantry', Icon: PackageIcon, labelKey: 'nav.pantry' },
  { path: '/settings', Icon: SettingsIcon, labelKey: 'nav.settings' },
];

export function DashboardPage() {
  const { activeProfile } = useProfile();
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const WIDGETS: { id: WidgetId; titleKey: string }[] = useMemo(() => [
    { id: 'routine', titleKey: 'habits.todayRoutine' },
    { id: 'today', titleKey: 'dashboard.todayHabits' },
    { id: 'goals', titleKey: 'dashboard.goalsSummary' },
    { id: 'kanban', titleKey: 'dashboard.kanbanCards' },
    { id: 'actions', titleKey: 'dashboard.shortcuts' },
    { id: 'calendar', titleKey: 'monthly.title' },
    { id: 'challenges', titleKey: 'habits.challengesTab' },
    { id: 'stats', titleKey: 'common.overview' },
  ], []);

  const [selectedZone, setSelectedZone] = useState<DayZone>(() => getCurrentDayZone());

  const [data, setData] = useState<any>({
    habits: [],
    completions: [],
    goals: [],
    blocks: [],
    boards: [],
    cards: [],
    sessions: [],
    books: [],
    challenges: [],
  });
  const [visible, setVisible] = useState<Record<WidgetId, boolean>>(() => {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    } catch {
      saved = {};
    }
    return {
      routine: true,
      today: true,
      goals: true,
      kanban: true,
      actions: true,
      calendar: true,
      challenges: true,
      stats: true,
      ...saved,
    };
  });
  const [showSettings, setShowSettings] = useState(false);
  const [calendarDate, setCalendarDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    if (!activeProfile) return;
    setLoading(true);
    setLoadError('');
    try {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const [habits, completions, goals, blocks, boards, sessions, books, challenges] = await Promise.all([
        dataService.getDailyHabits(),
        dataService.getDailyHabitCompletions(dateKey(now), dateKey(now)),
        dataService.getAnnualGoals(now.getFullYear()),
        dataService.getTimeBlocksRange(dateKey(start), dateKey(end)),
        dataService.getKanbanBoards(),
        dataService.getPomodoroSessionsRange(weekStart(), dateKey(now)),
        dataService.getReadingList(now.getFullYear()),
        dataService.getIntervalChallenges(),
      ]);
      const cards = boards[0] ? await dataService.getKanbanCards(boards[0].id) : [];
      setData({ habits, completions, goals, blocks, boards, cards, sessions, books, challenges });
    } catch (error) {
      console.error(error);
      setLoadError(t('common.loadError'));
      showToast(t('common.loadError'), 'error');
    } finally {
      setLoading(false);
    }
  }, [activeProfile, showToast, t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(visible));
  }, [visible]);

  const today = dateKey(new Date());
  const sharedMembers = activeProfile?.is_shared && activeProfile.shared_members.length >= 2
    ? activeProfile.shared_members
    : [];
  const useDual = sharedMembers.length >= 2;
  const completedHabits = data.completions.filter((item: any) => item.completed === true).length;

  const zonedHabitsToday = useMemo(() => {
    return data.habits
      .filter((h: any) => Boolean(h.day_zone) && isScheduledForDate(h.days_of_week, today))
      .sort((a: any, b: any) =>
        (a.start_time || '99:99').localeCompare(b.start_time || '99:99') ||
        (a.order_index || 0) - (b.order_index || 0)
      );
  }, [data.habits, today]);

  const activeZoneHabits = useMemo(
    () => zonedHabitsToday.filter((h: any) => h.day_zone === selectedZone),
    [zonedHabitsToday, selectedZone]
  );

  const toggleDashboardRoutineMember = async (habitId: string, member: string) => {
    const existing = data.completions.find((c: any) => c.habit_id === habitId && c.date === today);
    const currentMap = getMemberCompletionMap(existing);
    const nextMap = { ...currentMap, [member]: !currentMap[member] };
    const nextCompleted = sharedMembers.every((m) => Boolean(nextMap[m]));

    const prevCompletions = data.completions;
    setData((prev: any) => {
      const nextList = existing
        ? prev.completions.map((c: any) =>
            c.habit_id === habitId && c.date === today
              ? { ...c, completed: nextCompleted, member_completions: nextMap }
              : c
          )
        : [...prev.completions, { habit_id: habitId, date: today, completed: nextCompleted, member_completions: nextMap }];
      return { ...prev, completions: nextList };
    });

    try {
      await dataService.toggleDailyHabitCompletion(habitId, today, nextCompleted, {
        member_completions: nextMap,
      });
    } catch (error) {
      console.error(error);
      setData((prev: any) => ({ ...prev, completions: prevCompletions }));
      showToast('Failed to update routine', 'error');
    }
  };

  const toggleDashboardRoutineSingle = async (habitId: string, nextCompleted: boolean) => {
    const existing = data.completions.find((c: any) => c.habit_id === habitId && c.date === today);
    const prevCompletions = data.completions;
    setData((prev: any) => {
      const nextList = existing
        ? prev.completions.map((c: any) =>
            c.habit_id === habitId && c.date === today ? { ...c, completed: nextCompleted } : c
          )
        : [...prev.completions, { habit_id: habitId, date: today, completed: nextCompleted }];
      return { ...prev, completions: nextList };
    });

    try {
      await dataService.toggleDailyHabitCompletion(habitId, today, nextCompleted);
    } catch (error) {
      console.error(error);
      setData((prev: any) => ({ ...prev, completions: prevCompletions }));
      showToast('Failed to update routine', 'error');
    }
  };
  const doneCards = data.cards.filter((item: any) => /done|complete/i.test(item.column_title || '')).length;
  const monthDays = useMemo(
    () =>
      Array.from(
        { length: new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 0).getDate() },
        (_, index) => new Date(calendarDate.getFullYear(), calendarDate.getMonth(), index + 1)
      ),
    [calendarDate]
  );

  const greeting = useMemo(() => {
    const hour = new Date().getHours();
    if (hour < 12) return t('dashboard.greetingMorning');
    if (hour < 18) return t('dashboard.greetingAfternoon');
    return t('dashboard.greetingEvening');
  }, [t]);

  const widget = (id: WidgetId, content: React.ReactNode) =>
    visible[id] ? (
      <section className={`dashboard-widget dashboard-widget--${id}`} key={id}>
        <div className="dashboard-widget-header">
          <h2>{t(WIDGETS.find((item) => item.id === id)?.titleKey || '')}</h2>
        </div>
        {content}
      </section>
    ) : null;

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner" />
        <p>{t('common.loading')}</p>
      </div>
    );
  }

  const dateLocale = language === 'id' ? 'id-ID' : 'en-US';
  const todayBlocks = data.blocks.filter((item: any) => item.date === today);

  return (
    <div className="dashboard-view">
      <header className="dashboard-header">
        <div>
          <h1 className="greeting">
            {greeting}, {activeProfile?.name || 'there'}
          </h1>
          <p className="date-display">
            {new Date().toLocaleDateString(dateLocale, {
              weekday: 'long',
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </p>
        </div>
        <div className="dashboard-header-actions">
          <button
            type="button"
            className="btn-secondary"
            onClick={load}
            aria-label={t('common.refresh')}
            title={t('common.refresh')}
          >
            <RefreshIcon size={15} />
            <span>{t('common.refresh')}</span>
          </button>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setShowSettings(true)}
            aria-label={t('dashboard.widgets')}
            title={t('dashboard.widgets')}
          >
            <SlidersIcon size={15} />
            <span>{t('dashboard.widgets')}</span>
          </button>
        </div>
      </header>

      {loadError && (
        <div className="sm-error-banner" role="alert">
          <span>{loadError}</span>
          <button type="button" className="btn-secondary btn-sm" onClick={load}>
            {t('common.retry')}
          </button>
        </div>
      )}

      <div className="dashboard-grid-rich">
        {zonedHabitsToday.length > 0 &&
          widget(
            'routine',
            <div className="dashboard-routine-box">
              <div className="dashboard-zone-tabs" role="tablist" aria-label={t('habits.viewDayZones')}>
                {DAY_ZONES.map((z) => {
                  const isCurrent = selectedZone === z.key;
                  const count = zonedHabitsToday.filter((h: any) => h.day_zone === z.key).length;
                  return (
                    <button
                      key={z.key}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      className={`dashboard-zone-tab ${isCurrent ? 'active' : ''}`}
                      onClick={() => setSelectedZone(z.key)}
                    >
                      <span>{z.key.charAt(0).toUpperCase() + z.key.slice(1)}</span>
                      <small className="tabular-nums">{count}</small>
                    </button>
                  );
                })}
              </div>

              <div className="dashboard-routine-list">
                {activeZoneHabits.map((habit: any) => {
                  const comp = data.completions.find((c: any) => c.habit_id === habit.id && c.date === today);
                  const status = getDualStatus(comp, sharedMembers);
                  const memberMap = getMemberCompletionMap(comp);
                  return (
                    <div
                      key={habit.id}
                      className={`dashboard-routine-row ${status.allDone ? 'is-done' : ''}`}
                    >
                      <div className="dashboard-routine-info">
                        {habit.start_time && (
                          <span className="dashboard-routine-time tabular-nums">
                            {formatTimeShort(habit.start_time)}
                          </span>
                        )}
                        <span className="dashboard-routine-name">{habit.habit_name}</span>
                      </div>
                      {useDual ? (
                        <div className="dashboard-routine-dual">
                          {sharedMembers.map((member) => {
                            const checked = Boolean(memberMap[member]);
                            return (
                              <button
                                key={member}
                                type="button"
                                className={`dashboard-member-pill ${checked ? 'checked' : ''}`}
                                aria-pressed={checked}
                                aria-label={`${member}: ${habit.habit_name}`}
                                onClick={() => toggleDashboardRoutineMember(habit.id, member)}
                              >
                                {checked ? '✓ ' : ''}
                                {member}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <button
                          type="button"
                          className={`dashboard-member-pill ${status.allDone ? 'checked' : ''}`}
                          aria-pressed={status.allDone}
                          aria-label={`Toggle ${habit.habit_name}`}
                          onClick={() => toggleDashboardRoutineSingle(habit.id, !status.allDone)}
                        >
                          {status.allDone ? '✓ Done' : 'Check'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                className="btn-secondary btn-sm"
                onClick={() => navigate('/habits')}
              >
                {t('nav.habits')}
              </button>
            </div>
          )}

        {widget(
          'today',
          <div className="dashboard-list">
            <strong className="tabular-nums">
              {completedHabits}/{data.habits.length} {t('dashboard.completed')}
            </strong>
            {todayBlocks.slice(0, 4).map((item: any) => (
              <span key={item.id} className="dashboard-block-row tabular-nums">
                {(item.start_time || '').slice(0, 5)} {item.activity}
              </span>
            ))}
            {todayBlocks.length === 0 && (
              <p className="sm-empty-state">
                {data.habits.length === 0
                  ? t('dashboard.noHabitsYet')
                  : t('dashboard.noBlocksToday')}
              </p>
            )}
          </div>
        )}

        {widget(
          'goals',
          <div className="dashboard-list">
            {data.goals.slice(0, 5).map((goal: any) => (
              <div key={goal.id} className="dashboard-goal-item">
                <span>{goal.title}</span>
                <div className="dashboard-progress">
                  <i style={{ width: `${goal.progress || 0}%` }} />
                </div>
              </div>
            ))}
            {data.goals.length === 0 && <p className="sm-empty-state">{t('common.noData')}</p>}
          </div>
        )}

        {widget(
          'kanban',
          <div className="dashboard-list">
            <select
              className="dashboard-select"
              aria-label={t('dashboard.kanbanCards')}
              onChange={async (event) => {
                if (!event.currentTarget.value) return;
                const cards = await dataService.getKanbanCards(event.currentTarget.value);
                setData((prev: any) => ({ ...prev, cards }));
              }}
            >
              <option value={data.boards[0]?.id || ''}>
                {data.boards[0]?.title || 'No board selected'}
              </option>
              {data.boards.slice(1).map((board: any) => (
                <option key={board.id} value={board.id}>
                  {board.title}
                </option>
              ))}
            </select>
            <strong className="tabular-nums">{data.cards.length} {t('dashboard.cardsCount')}</strong>
            <span className="tabular-nums">
              {data.cards.filter((item: any) => item.priority === 'high').length} {t('dashboard.highPriority')}
            </span>
            <button type="button" className="btn-secondary" onClick={() => navigate('/kanban')}>
              {t('dashboard.openBoard')}
            </button>
          </div>
        )}

        {widget(
          'actions',
          <div className="dashboard-module-grid">
            {MODULE_SHORTCUTS.map(({ path, Icon, labelKey }) => {
              const label = t(labelKey);
              return (
                <Link key={path} to={path} className="dashboard-module-tile" aria-label={label}>
                  <span className="dashboard-module-icon">
                    <Icon size={20} />
                  </span>
                  <span className="dashboard-module-label">{label}</span>
                </Link>
              );
            })}
          </div>
        )}

        {widget(
          'calendar',
          <div>
            <div className="dashboard-calendar-nav">
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() =>
                  setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1))
                }
              >
                {t('monthly.prevMonth')}
              </button>
              <strong>
                {calendarDate.toLocaleDateString(dateLocale, { month: 'long', year: 'numeric' })}
              </strong>
              <button
                type="button"
                className="btn-ghost btn-sm"
                onClick={() =>
                  setCalendarDate(new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1))
                }
              >
                {t('monthly.nextMonth')}
              </button>
            </div>
            <div className="dashboard-calendar">
              {monthDays.map((date) => {
                const key = dateKey(date);
                const count = data.blocks.filter((item: any) => item.date === key).length;
                return (
                  <button
                    type="button"
                    className={`tabular-nums ${key === today ? 'today' : ''}`}
                    key={key}
                    onClick={() => navigate('/monthly')}
                    aria-label={`${date.toLocaleDateString(dateLocale)}${count ? `, ${count} scheduled` : ''}`}
                  >
                    {date.getDate()}
                    {count > 0 && <small>{count}</small>}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {widget(
          'challenges',
          <div className="dashboard-list">
            {data.challenges.slice(0, 4).map((challenge: any) => (
              <div key={challenge.id} className="dashboard-challenge-row">
                <strong>{challenge.title}</strong>
                <span className="tabular-nums">
                  {challenge.start_date} to {challenge.end_date}
                </span>
              </div>
            ))}
            {data.challenges.length === 0 && (
              <p className="sm-empty-state">{t('dashboard.noActiveChallenges')}</p>
            )}
            <button type="button" className="btn-secondary" onClick={() => navigate('/habits')}>
              {t('dashboard.openHabits')}
            </button>
          </div>
        )}

        {widget(
          'stats',
          <div className="dashboard-stat-list">
            <div>
              <strong className="tabular-nums">{completedHabits}</strong>
              <span>{t('dashboard.habitsToday')}</span>
            </div>
            <div>
              <strong className="tabular-nums">
                {data.sessions.filter((item: any) => item.was_completed).length}
              </strong>
              <span>{t('dashboard.pomodoros')}</span>
            </div>
            <div>
              <strong className="tabular-nums">{doneCards}</strong>
              <span>{t('dashboard.cardsDone')}</span>
            </div>
            <div>
              <strong className="tabular-nums">
                {data.books.filter((item: any) => item.completed).length}/{data.books.length}
              </strong>
              <span>{t('dashboard.books')}</span>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        title={t('dashboard.customizeWidgets')}
        size="small"
      >
        <div className="dashboard-dialog-list">
          {WIDGETS.map((item) => (
            <label key={item.id} className="dashboard-dialog-item">
              <input
                type="checkbox"
                checked={visible[item.id]}
                onChange={(event) => {
                  const checked = event.currentTarget.checked;
                  setVisible((prev) => ({ ...prev, [item.id]: checked }));
                }}
              />
              <span>{t(item.titleKey)}</span>
            </label>
          ))}
          <button
            type="button"
            className="btn-primary"
            onClick={() => setShowSettings(false)}
          >
            {t('common.save')}
          </button>
        </div>
      </Modal>
    </div>
  );
}

export default DashboardPage;
