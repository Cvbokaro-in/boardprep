-- ============================================================================
-- Migration: study_time_by_area.sql
-- Splits the daily study time (study_time) by where the student spent it: revision sheets, mock tests, digital books, etc.
-- Written only by the server (service role). The admin "Activity Log" page reads it together with xp_log.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.study_time_by_area (
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    activity_date DATE NOT NULL DEFAULT ((now() AT TIME ZONE 'Asia/Kolkata')::date),
    area TEXT NOT NULL,
    seconds INTEGER NOT NULL DEFAULT 0 CHECK (seconds >= 0 AND seconds <= 21600),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (student_id, activity_date, area)
);

CREATE INDEX IF NOT EXISTS study_time_by_area_date_idx ON public.study_time_by_area (activity_date DESC);

ALTER TABLE public.study_time_by_area ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.study_time_by_area FROM anon, authenticated;
