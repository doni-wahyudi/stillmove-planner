export type DayZone = 'pagi' | 'siang' | 'sore' | 'malam';

export interface RoutineHabitLike {
  id: string;
  habit_name: string;
  order_index?: number;
  is_active?: boolean;
  day_zone?: DayZone | null;
  start_time?: string | null;
  end_time?: string | null;
  days_of_week?: number[] | null;
  target_count?: number | null;
  target_unit?: string | null;
}

export interface RoutineCompletionLike {
  id?: string;
  habit_id: string;
  date: string;
  completed?: boolean;
  notes?: string | null;
  count_value?: number | null;
  member_completions?: Record<string, boolean> | null;
}

export interface DailyTargetItem {
  id: string;
  title: string;
  target_type: 'rule' | 'sleep_wake' | 'sleep_bed' | 'weekly_day' | 'count';
  target_time?: string | null;
  days_of_week?: number[] | null;
  linked_habit_id?: string | null;
  order_index?: number;
}

export const DAY_ZONES: Array<{
  key: DayZone;
  labelKey: string;
  windowLabel: string;
  defaultStart: string;
  defaultEnd: string;
}> = [
  { key: 'pagi', labelKey: 'habits.zonePagi', windowLabel: '03:30 - 11:00', defaultStart: '05:00', defaultEnd: '05:30' },
  { key: 'siang', labelKey: 'habits.zoneSiang', windowLabel: '11:00 - 15:00', defaultStart: '12:00', defaultEnd: '12:30' },
  { key: 'sore', labelKey: 'habits.zoneSore', windowLabel: '15:00 - 18:00', defaultStart: '15:30', defaultEnd: '16:00' },
  { key: 'malam', labelKey: 'habits.zoneMalam', windowLabel: '18:00 - 21:30', defaultStart: '18:30', defaultEnd: '19:00' },
];

export function getCurrentDayZone(date = new Date()): DayZone {
  const minutes = date.getHours() * 60 + date.getMinutes();
  if (minutes >= 210 && minutes < 660) return 'pagi'; // 03:30 - 10:59
  if (minutes >= 660 && minutes < 900) return 'siang'; // 11:00 - 14:59
  if (minutes >= 900 && minutes < 1080) return 'sore'; // 15:00 - 17:59
  return 'malam'; // 18:00 - 03:29
}

export function getWeekdayFromDateKey(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1).getDay(); // 0=Sun .. 6=Sat
}

export function isScheduledForDate(
  daysOfWeek: number[] | null | undefined,
  dateKey: string
): boolean {
  if (!daysOfWeek || daysOfWeek.length === 0) return true;
  return daysOfWeek.includes(getWeekdayFromDateKey(dateKey));
}

export function formatTimeShort(time?: string | null): string {
  if (!time) return '';
  return time.slice(0, 5);
}

export function getMemberCompletionMap(
  completion?: RoutineCompletionLike | null
): Record<string, boolean> {
  if (!completion?.member_completions || typeof completion.member_completions !== 'object') {
    return {};
  }
  return completion.member_completions;
}

export function getDualStatus(
  completion: RoutineCompletionLike | undefined,
  members: string[]
): { doneCount: number; total: number; allDone: boolean; anyDone: boolean } {
  if (members.length === 0) {
    const done = Boolean(completion?.completed);
    return { doneCount: done ? 1 : 0, total: 1, allDone: done, anyDone: done };
  }
  const map = getMemberCompletionMap(completion);
  const doneCount = members.filter((m) => Boolean(map[m])).length;
  return {
    doneCount,
    total: members.length,
    allDone: doneCount === members.length,
    anyDone: doneCount > 0,
  };
}
