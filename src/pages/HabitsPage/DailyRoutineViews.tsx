import { useMemo, useState } from 'react';
import {
  DAY_ZONES,
  DayZone,
  DailyTargetItem,
  RoutineCompletionLike,
  RoutineHabitLike,
  formatTimeShort,
  getCurrentDayZone,
  getDualStatus,
  getMemberCompletionMap,
  getWeekdayFromDateKey,
  isScheduledForDate,
} from '@/utils/routineHelpers';

export type DailySubView = 'zones' | 'timeblocks' | 'matrix';

interface DailyRoutineViewsProps {
  subView: 'zones' | 'timeblocks';
  selectedDate: string;
  onChangeDate: (nextDate: string) => void;
  todayKey: string;
  habits: RoutineHabitLike[];
  completionMap: Map<string, RoutineCompletionLike>;
  targets: DailyTargetItem[];
  isShared: boolean;
  sharedMembers: string[];
  isSaving: boolean;
  t: (key: string) => string;
  onToggleSingle: (habitId: string, date: string, nextCompleted: boolean) => void;
  onToggleMember: (habitId: string, date: string, member: string) => void;
  onAddZoneHabit: (payload: {
    habit_name: string;
    day_zone: DayZone;
    start_time: string;
    end_time: string;
  }) => Promise<void>;
  onUpdateHabitMeta: (
    habitId: string,
    updates: Partial<Pick<RoutineHabitLike, 'habit_name' | 'day_zone' | 'start_time' | 'end_time' | 'days_of_week'>>
  ) => Promise<void>;
  onDeleteHabit: (habitId: string) => void;
  onAddTarget: (title: string) => Promise<void>;
  onDeleteTarget: (id: string) => Promise<void>;
  onLoadPreset: () => Promise<void>;
  onSyncToWeekly: (dateKey: string) => Promise<void>;
}

const WEEKDAY_LABELS = [
  { dow: 0, short: 'Sun' },
  { dow: 1, short: 'Mon' },
  { dow: 2, short: 'Tue' },
  { dow: 3, short: 'Wed' },
  { dow: 4, short: 'Thu' },
  { dow: 5, short: 'Fri' },
  { dow: 6, short: 'Sat' },
];

export function DailyRoutineViews({
  subView,
  selectedDate,
  onChangeDate,
  todayKey,
  habits,
  completionMap,
  targets,
  isShared,
  sharedMembers,
  isSaving,
  t,
  onToggleSingle,
  onToggleMember,
  onAddZoneHabit,
  onUpdateHabitMeta,
  onDeleteHabit,
  onAddTarget,
  onDeleteTarget,
  onLoadPreset,
  onSyncToWeekly,
}: DailyRoutineViewsProps) {
  const activeMembers = isShared && sharedMembers.length >= 2 ? sharedMembers : [];
  const useDual = activeMembers.length >= 2;
  const currentZone = getCurrentDayZone();
  const isTodaySelected = selectedDate === todayKey;
  const selectedDow = getWeekdayFromDateKey(selectedDate);

  const [targetsCollapsed, setTargetsCollapsed] = useState(false);
  const [newTargetTitle, setNewTargetTitle] = useState('');
  const [addingZone, setAddingZone] = useState<DayZone | null>(null);
  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitStart, setNewHabitStart] = useState('05:00');
  const [newHabitEnd, setNewHabitEnd] = useState('05:30');
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editZone, setEditZone] = useState<DayZone | ''>('');
  const [editStart, setEditStart] = useState('');
  const [editEnd, setEditEnd] = useState('');
  const [editDays, setEditDays] = useState<number[]>([]);

  const scheduledHabits = useMemo(
    () => habits.filter((h) => isScheduledForDate(h.days_of_week, selectedDate)),
    [habits, selectedDate]
  );

  const totalProgress = useMemo(() => {
    let completed = 0;
    let totalChecks = 0;
    scheduledHabits.forEach((h) => {
      const comp = completionMap.get(`${h.id}:${selectedDate}`);
      const status = getDualStatus(comp, activeMembers);
      completed += status.doneCount;
      totalChecks += status.total;
    });
    const percent = totalChecks > 0 ? Math.round((completed / totalChecks) * 100) : 0;
    return { completed, totalChecks, percent };
  }, [scheduledHabits, completionMap, selectedDate, activeMembers]);

  const habitsByZone = useMemo(() => {
    const grouped: Record<DayZone | 'unassigned', RoutineHabitLike[]> = {
      pagi: [],
      siang: [],
      sore: [],
      malam: [],
      unassigned: [],
    };
    scheduledHabits.forEach((h) => {
      if (h.day_zone && grouped[h.day_zone]) {
        grouped[h.day_zone].push(h);
      } else {
        grouped.unassigned.push(h);
      }
    });
    (Object.keys(grouped) as Array<keyof typeof grouped>).forEach((key) => {
      grouped[key].sort((a, b) => {
        const tA = a.start_time || '99:99';
        const tB = b.start_time || '99:99';
        if (tA !== tB) return tA.localeCompare(tB);
        return (a.order_index || 0) - (b.order_index || 0);
      });
    });
    return grouped;
  }, [scheduledHabits]);

  const timeBlockGroups = useMemo(() => {
    const timed = scheduledHabits
      .filter((h) => Boolean(h.start_time))
      .sort((a, b) => (a.start_time || '').localeCompare(b.start_time || '') || (a.order_index || 0) - (b.order_index || 0));
    const flexible = scheduledHabits
      .filter((h) => !h.start_time)
      .sort((a, b) => (a.order_index || 0) - (b.order_index || 0));
    return { timed, flexible };
  }, [scheduledHabits]);

  const openEditHabit = (habit: RoutineHabitLike) => {
    setEditingHabitId(habit.id);
    setEditName(habit.habit_name);
    setEditZone(habit.day_zone || '');
    setEditStart(formatTimeShort(habit.start_time));
    setEditEnd(formatTimeShort(habit.end_time));
    setEditDays(Array.isArray(habit.days_of_week) ? habit.days_of_week : []);
  };

  const handleSaveEdit = async () => {
    if (!editingHabitId) return;
    await onUpdateHabitMeta(editingHabitId, {
      habit_name: editName.trim() || 'Untitled habit',
      day_zone: editZone || null,
      start_time: editStart || null,
      end_time: editEnd || null,
      days_of_week: editDays.length > 0 ? editDays : null,
    });
    setEditingHabitId(null);
  };

  const handleQuickAddSubmit = async (zone: DayZone) => {
    if (!newHabitName.trim()) return;
    await onAddZoneHabit({
      habit_name: newHabitName.trim(),
      day_zone: zone,
      start_time: newHabitStart,
      end_time: newHabitEnd,
    });
    setNewHabitName('');
    setAddingZone(null);
  };

  const handleTargetSubmit = async () => {
    if (!newTargetTitle.trim()) return;
    await onAddTarget(newTargetTitle.trim());
    setNewTargetTitle('');
  };

  const renderCheckControls = (habit: RoutineHabitLike) => {
    const comp = completionMap.get(`${habit.id}:${selectedDate}`);
    if (useDual) {
      const memberMap = getMemberCompletionMap(comp);
      return (
        <div className="routine-dual-checks" role="group" aria-label={`Member checkmarks for ${habit.habit_name}`}>
          {activeMembers.map((member) => {
            const checked = Boolean(memberMap[member]);
            return (
              <button
                key={member}
                type="button"
                className={`routine-member-pill ${checked ? 'checked' : ''}`}
                aria-pressed={checked}
                aria-label={`${member}: ${habit.habit_name}`}
                onClick={() => onToggleMember(habit.id, selectedDate, member)}
              >
                <span className="routine-member-mark" aria-hidden="true">
                  {checked ? '✓' : ''}
                </span>
                <span>{member}</span>
              </button>
            );
          })}
        </div>
      );
    }

    const checked = Boolean(comp?.completed);
    return (
      <button
        type="button"
        className={`routine-single-check ${checked ? 'checked' : ''}`}
        aria-pressed={checked}
        aria-label={`Toggle ${habit.habit_name}`}
        onClick={() => onToggleSingle(habit.id, selectedDate, !checked)}
      >
        {checked ? '✓' : ''}
      </button>
    );
  };

  const renderHabitRow = (habit: RoutineHabitLike, showZoneBadge = false) => {
    const comp = completionMap.get(`${habit.id}:${selectedDate}`);
    const status = getDualStatus(comp, activeMembers);
    const timeStr = formatTimeShort(habit.start_time);
    const endStr = formatTimeShort(habit.end_time);
    const isEditing = editingHabitId === habit.id;

    if (isEditing) {
      return (
        <div className="routine-item routine-item--editing" key={habit.id}>
          <input
            type="text"
            className="form-input"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            aria-label="Edit routine name"
          />
          <div className="routine-edit-row">
            <select
              className="form-select"
              value={editZone}
              onChange={(e) => setEditZone(e.target.value as DayZone | '')}
              aria-label="Day zone"
            >
              <option value="">{t('habits.zoneGeneral')}</option>
              {DAY_ZONES.map((z) => (
                <option key={z.key} value={z.key}>
                  {t(z.labelKey)}
                </option>
              ))}
            </select>
            <input
              type="time"
              className="form-input"
              value={editStart}
              onChange={(e) => setEditStart(e.target.value)}
              aria-label="Start time"
            />
            <input
              type="time"
              className="form-input"
              value={editEnd}
              onChange={(e) => setEditEnd(e.target.value)}
              aria-label="End time"
            />
          </div>
          <div className="routine-edit-days">
            {WEEKDAY_LABELS.map((w) => {
              const active = editDays.includes(w.dow);
              return (
                <button
                  key={w.dow}
                  type="button"
                  className={`routine-day-chip ${active ? 'active' : ''}`}
                  aria-pressed={active}
                  onClick={() =>
                    setEditDays((prev) =>
                      prev.includes(w.dow) ? prev.filter((d) => d !== w.dow) : [...prev, w.dow]
                    )
                  }
                >
                  {w.short}
                </button>
              );
            })}
          </div>
          <div className="routine-edit-actions">
            <button type="button" className="btn-primary btn-sm" onClick={handleSaveEdit}>
              Save
            </button>
            <button type="button" className="btn-secondary btn-sm" onClick={() => setEditingHabitId(null)}>
              Cancel
            </button>
          </div>
        </div>
      );
    }

    return (
      <div
        className={`routine-item ${status.allDone ? 'is-complete' : status.anyDone ? 'is-partial' : ''}`}
        key={habit.id}
      >
        <div className="routine-item-main">
          <div className="routine-item-top">
            {timeStr && (
              <span className="routine-time-tag tabular-nums">
                {endStr ? `${timeStr}-${endStr}` : timeStr}
              </span>
            )}
            {showZoneBadge && habit.day_zone && (
              <span className="routine-zone-chip">
                {habit.day_zone.charAt(0).toUpperCase() + habit.day_zone.slice(1)}
              </span>
            )}
            {habit.target_count && (
              <span className="routine-target-tag tabular-nums">
                {habit.target_count}
                {habit.target_unit ? ` ${habit.target_unit}` : ''}
              </span>
            )}
            {habit.days_of_week?.includes(5) && habit.days_of_week.length === 1 && (
              <span className="routine-special-tag">{t('habits.fridayOnly')}</span>
            )}
            {habit.days_of_week?.includes(0) && habit.days_of_week.length === 1 && (
              <span className="routine-special-tag">{t('habits.sundayOnly')}</span>
            )}
          </div>
          <span className="routine-item-name">{habit.habit_name}</span>
        </div>

        <div className="routine-item-controls">
          {renderCheckControls(habit)}
          <div className="routine-item-meta-actions">
            <button
              type="button"
              className="routine-mini-btn"
              onClick={() => openEditHabit(habit)}
              aria-label={`Edit ${habit.habit_name}`}
              title="Edit time or zone"
            >
              Edit
            </button>
            <button
              type="button"
              className="routine-mini-btn routine-mini-btn--danger"
              onClick={() => onDeleteHabit(habit.id)}
              aria-label={`Delete ${habit.habit_name}`}
              title="Delete"
            >
              x
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="routine-workspace">
      {/* Top Routine Control Bar */}
      <div className="routine-bar">
        <div className="routine-bar-left">
          <label className="routine-date-label">
            <span>Date</span>
            <input
              type="date"
              className="form-input"
              value={selectedDate}
              onChange={(e) => onChangeDate(e.target.value)}
            />
          </label>
          {selectedDate !== todayKey && (
            <button type="button" className="btn-secondary btn-sm" onClick={() => onChangeDate(todayKey)}>
              {t('habits.jumpToday')}
            </button>
          )}
          <div className="routine-progress-pill tabular-nums">
            <strong>{totalProgress.percent}%</strong>
            <span>
              {totalProgress.completed}/{totalProgress.totalChecks}
            </span>
          </div>
          {useDual && (
            <span className="routine-shared-badge">
              Dual: {activeMembers.join(' & ')}
            </span>
          )}
        </div>

        <div className="routine-bar-actions">
          {subView === 'timeblocks' && (
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={() => onSyncToWeekly(selectedDate)}
              disabled={isSaving}
            >
              {t('habits.syncToWeekly')}
            </button>
          )}
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={onLoadPreset}
            disabled={isSaving}
          >
            {t('habits.loadRoutinePreset')}
          </button>
        </div>
      </div>

      {/* Pinned Target Harian Strip */}
      <section className="daily-targets-card" aria-label={t('habits.dailyTargets')}>
        <div className="daily-targets-header">
          <div>
            <h3>{t('habits.dailyTargets')}</h3>
            <span className="daily-targets-count tabular-nums">{targets.length}</span>
          </div>
          <button
            type="button"
            className="btn-secondary btn-sm"
            onClick={() => setTargetsCollapsed((c) => !c)}
          >
            {targetsCollapsed ? 'Show' : 'Hide'}
          </button>
        </div>

        {!targetsCollapsed && (
          <>
            {targets.length === 0 ? (
              <p className="daily-targets-empty">
                No daily targets yet. Add one below or click "{t('habits.loadRoutinePreset')}".
              </p>
            ) : (
              <ol className="daily-targets-grid">
                {targets.map((target, idx) => {
                  const isSpecialDay =
                    Array.isArray(target.days_of_week) && target.days_of_week.length > 0;
                  const activeToday = !isSpecialDay || target.days_of_week!.includes(selectedDow);
                  const linkedComp = target.linked_habit_id
                    ? completionMap.get(`${target.linked_habit_id}:${selectedDate}`)
                    : undefined;
                  const linkedStatus = target.linked_habit_id
                    ? getDualStatus(linkedComp, activeMembers)
                    : null;

                  return (
                    <li
                      key={target.id}
                      className={`daily-target-chip ${
                        !activeToday ? 'is-inactive-day' : ''
                      } ${linkedStatus?.allDone ? 'is-done' : linkedStatus?.anyDone ? 'is-partial' : ''}`}
                    >
                      <span className="daily-target-num tabular-nums">{idx + 1}</span>
                      <span className="daily-target-title">{target.title}</span>
                      {linkedStatus && (
                        <span className="daily-target-status tabular-nums">
                          {linkedStatus.allDone
                            ? '✓'
                            : useDual
                            ? `${linkedStatus.doneCount}/${linkedStatus.total}`
                            : ''}
                        </span>
                      )}
                      {isSpecialDay && activeToday && (
                        <span className="daily-target-today-tag">Today</span>
                      )}
                      <button
                        type="button"
                        className="daily-target-remove"
                        onClick={() => onDeleteTarget(target.id)}
                        aria-label={`Remove target ${target.title}`}
                      >
                        x
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}

            <div className="daily-target-add-row">
              <input
                type="text"
                className="form-input"
                placeholder="Add daily commitment (e.g. Bangun jam 03.30 WIB)"
                value={newTargetTitle}
                onChange={(e) => setNewTargetTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleTargetSubmit();
                }}
              />
              <button
                type="button"
                className="btn-primary btn-sm"
                onClick={handleTargetSubmit}
                disabled={isSaving || !newTargetTitle.trim()}
              >
                + {t('habits.addTarget')}
              </button>
            </div>
          </>
        )}
      </section>

      {/* Sub-view 1: Day Zones (Pagi / Siang / Sore / Malam) */}
      {subView === 'zones' && (
        <>
          <div className="routine-zones-grid">
            {DAY_ZONES.map((zone) => {
              const items = habitsByZone[zone.key];
              const isCurrent = isTodaySelected && currentZone === zone.key;
              let zDone = 0;
              let zTotal = 0;
              items.forEach((h) => {
                const st = getDualStatus(completionMap.get(`${h.id}:${selectedDate}`), activeMembers);
                zDone += st.doneCount;
                zTotal += st.total;
              });

              return (
                <section
                  key={zone.key}
                  className={`routine-zone-card ${isCurrent ? 'is-current-zone' : ''}`}
                  aria-label={t(zone.labelKey)}
                >
                  <div className="routine-zone-header">
                    <div>
                      <div className="routine-zone-title-row">
                        <h3>{t(zone.labelKey)}</h3>
                        {isCurrent && <span className="routine-now-badge">{t('habits.activeNow')}</span>}
                      </div>
                      <span className="routine-zone-window tabular-nums">{zone.windowLabel}</span>
                    </div>
                    <span className="routine-zone-counter tabular-nums">
                      {zDone}/{zTotal}
                    </span>
                  </div>

                  <div className="routine-zone-list">
                    {items.length === 0 ? (
                      <p className="routine-zone-empty">No items in this zone.</p>
                    ) : (
                      items.map((habit) => renderHabitRow(habit, false))
                    )}
                  </div>

                  {addingZone === zone.key ? (
                    <div className="routine-zone-add-form">
                      <input
                        type="text"
                        className="form-input"
                        placeholder="Activity name..."
                        value={newHabitName}
                        onChange={(e) => setNewHabitName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleQuickAddSubmit(zone.key);
                          if (e.key === 'Escape') setAddingZone(null);
                        }}
                        autoFocus
                      />
                      <div className="routine-zone-add-times">
                        <input
                          type="time"
                          className="form-input"
                          value={newHabitStart}
                          onChange={(e) => setNewHabitStart(e.target.value)}
                          aria-label="Start time"
                        />
                        <input
                          type="time"
                          className="form-input"
                          value={newHabitEnd}
                          onChange={(e) => setNewHabitEnd(e.target.value)}
                          aria-label="End time"
                        />
                      </div>
                      <div className="routine-edit-actions">
                        <button
                          type="button"
                          className="btn-primary btn-sm"
                          onClick={() => handleQuickAddSubmit(zone.key)}
                          disabled={!newHabitName.trim()}
                        >
                          Add
                        </button>
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          onClick={() => setAddingZone(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="routine-zone-add-trigger"
                      onClick={() => {
                        setAddingZone(zone.key);
                        setNewHabitName('');
                        setNewHabitStart(zone.defaultStart);
                        setNewHabitEnd(zone.defaultEnd);
                      }}
                    >
                      + {t('habits.addHabit')}
                    </button>
                  )}
                </section>
              );
            })}
          </div>

          {habitsByZone.unassigned.length > 0 && (
            <section className="routine-flexible-card">
              <div className="routine-zone-header">
                <h3>{t('habits.zoneGeneral')}</h3>
                <span className="routine-zone-counter tabular-nums">
                  {habitsByZone.unassigned.length}
                </span>
              </div>
              <div className="routine-flexible-list">
                {habitsByZone.unassigned.map((habit) => renderHabitRow(habit, false))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Sub-view 2: Time Blocks (Chronological Timeline) */}
      {subView === 'timeblocks' && (
        <div className="routine-timeline-layout">
          <section className="routine-timeline-card">
            <div className="routine-zone-header">
              <div>
                <h3>{t('habits.viewTimeBlocks')}</h3>
                <span className="routine-zone-window tabular-nums">
                  03:30 - 21:30 ({timeBlockGroups.timed.length} scheduled)
                </span>
              </div>
            </div>
            {timeBlockGroups.timed.length === 0 ? (
              <p className="routine-zone-empty">
                No time-blocked habits yet. Edit any habit to add a start time or load the Despa &amp; Doni routine.
              </p>
            ) : (
              <div className="routine-timeline-list">
                {timeBlockGroups.timed.map((habit) => renderHabitRow(habit, true))}
              </div>
            )}
          </section>

          {timeBlockGroups.flexible.length > 0 && (
            <section className="routine-flexible-card">
              <div className="routine-zone-header">
                <h3>{t('habits.zoneGeneral')}</h3>
                <span className="routine-zone-counter tabular-nums">
                  {timeBlockGroups.flexible.length}
                </span>
              </div>
              <div className="routine-flexible-list">
                {timeBlockGroups.flexible.map((habit) => renderHabitRow(habit, true))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
