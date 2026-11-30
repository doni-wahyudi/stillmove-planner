-- ============================================================================
-- DAILY ROUTINE (DAY ZONES + TIME BLOCKS), TARGET HARIAN & DUAL CHECKMARKS
-- Safe, idempotent migration for Stillmove Planner (Supabase Postgres).
-- Run this script once in your Supabase SQL Editor.
-- ============================================================================

-- 1. Extend sub_profiles to support dedicated Shared Profiles (e.g. "Despa & Doni")
ALTER TABLE public.sub_profiles
  ADD COLUMN IF NOT EXISTS is_shared BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS shared_members TEXT[] NOT NULL DEFAULT '{}';

-- 2. Extend daily_habits for Day Zones, Time Blocks, Weekday Rules & Count Targets
ALTER TABLE public.daily_habits
  ADD COLUMN IF NOT EXISTS day_zone TEXT,
  ADD COLUMN IF NOT EXISTS start_time TIME,
  ADD COLUMN IF NOT EXISTS end_time TIME,
  ADD COLUMN IF NOT EXISTS days_of_week SMALLINT[],
  ADD COLUMN IF NOT EXISTS target_count INTEGER,
  ADD COLUMN IF NOT EXISTS target_unit TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'daily_habits_day_zone_check'
      AND conrelid = 'public.daily_habits'::regclass
  ) THEN
    ALTER TABLE public.daily_habits
      ADD CONSTRAINT daily_habits_day_zone_check
      CHECK (day_zone IS NULL OR day_zone IN ('pagi', 'siang', 'sore', 'malam'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'daily_habits_target_count_check'
      AND conrelid = 'public.daily_habits'::regclass
  ) THEN
    ALTER TABLE public.daily_habits
      ADD CONSTRAINT daily_habits_target_count_check
      CHECK (target_count IS NULL OR target_count > 0);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_daily_habits_profile_zone
  ON public.daily_habits (profile_id, day_zone, order_index);

-- 3. Extend daily_habit_completions for Dual Member Checkmarks & Count Tracking
ALTER TABLE public.daily_habit_completions
  ADD COLUMN IF NOT EXISTS count_value INTEGER,
  ADD COLUMN IF NOT EXISTS member_completions JSONB NOT NULL DEFAULT '{}'::jsonb;

CREATE INDEX IF NOT EXISTS idx_daily_habit_completions_profile_date
  ON public.daily_habit_completions (profile_id, date);

-- 4. Create daily_targets table (for "Target Harian" core commitments per profile)
CREATE TABLE IF NOT EXISTS public.daily_targets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES public.sub_profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  target_type TEXT NOT NULL DEFAULT 'rule'
    CHECK (target_type IN ('rule', 'sleep_wake', 'sleep_bed', 'weekly_day', 'count')),
  target_time TIME,
  days_of_week SMALLINT[],
  linked_habit_id UUID REFERENCES public.daily_habits(id) ON DELETE SET NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for RLS & sorted lookups
CREATE INDEX IF NOT EXISTS idx_daily_targets_user
  ON public.daily_targets (user_id);

CREATE INDEX IF NOT EXISTS idx_daily_targets_profile_order
  ON public.daily_targets (profile_id, order_index);

-- Enable Row Level Security with cached (select auth.uid()) checks
ALTER TABLE public.daily_targets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own daily targets" ON public.daily_targets;
CREATE POLICY "Users can view their own daily targets"
  ON public.daily_targets FOR SELECT
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert their own daily targets" ON public.daily_targets;
CREATE POLICY "Users can insert their own daily targets"
  ON public.daily_targets FOR INSERT
  TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update their own daily targets" ON public.daily_targets;
CREATE POLICY "Users can update their own daily targets"
  ON public.daily_targets FOR UPDATE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id)
  WITH CHECK ((SELECT auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can delete their own daily targets" ON public.daily_targets;
CREATE POLICY "Users can delete their own daily targets"
  ON public.daily_targets FOR DELETE
  TO authenticated
  USING ((SELECT auth.uid()) = user_id);

-- Reuse updated_at trigger function if present
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_proc WHERE proname = 'update_updated_at_column'
  ) AND NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_daily_targets_updated_at'
  ) THEN
    CREATE TRIGGER update_daily_targets_updated_at
      BEFORE UPDATE ON public.daily_targets
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END $$;

-- 5. Quick Verification Query (returns newly added columns and daily_targets table)
SELECT table_name, column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND (
    (table_name = 'sub_profiles' AND column_name IN ('is_shared', 'shared_members'))
    OR (table_name = 'daily_habits' AND column_name IN ('day_zone', 'start_time', 'end_time', 'days_of_week', 'target_count', 'target_unit'))
    OR (table_name = 'daily_habit_completions' AND column_name IN ('count_value', 'member_completions'))
    OR (table_name = 'daily_targets')
  )
ORDER BY table_name, ordinal_position;
