-- ============================================================================
-- Migration: xp_log.sql
-- One row per thing a student did that earns XP (mock test, Question of the Day, revision sheet, paper, tutor question,
-- daily 15-minute goal). It is both the XP ledger the leaderboard adds up and the per-student action log.
-- Written only by the server (service role). (student_id, kind, item_key) is unique, so the same thing cannot earn XP twice.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.xp_log (
    id BIGSERIAL PRIMARY KEY,
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    item_key TEXT NOT NULL,
    xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0 AND xp <= 1000),
    seconds INTEGER NOT NULL DEFAULT 0 CHECK (seconds >= 0),
    detail JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT unique_xp_log UNIQUE (student_id, kind, item_key)
);

CREATE INDEX IF NOT EXISTS xp_log_student_created_idx ON public.xp_log (student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS xp_log_created_idx ON public.xp_log (created_at DESC);

ALTER TABLE public.xp_log ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.xp_log FROM anon, authenticated;
