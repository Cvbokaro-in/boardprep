-- ============================================================================
-- Migration: activity_and_flags.sql
-- What each student did in each visit (screen and seconds), and the AI tutor messages flagged for the admin.
-- Written and read only by the server (service role); students never touch these.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.activity_log (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    visit_start TIMESTAMPTZ NOT NULL,
    screen TEXT NOT NULL CHECK (char_length(screen) BETWEEN 1 AND 200),
    seconds INTEGER NOT NULL CHECK (seconds >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT unique_activity_screen UNIQUE (student_id, visit_start, screen)
);

CREATE INDEX IF NOT EXISTS activity_log_student_idx ON public.activity_log (student_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.ai_flags (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    class_level SMALLINT NOT NULL,
    reason TEXT NOT NULL CHECK (reason IN ('off_study', 'unsafe', 'other_language')),
    message TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS ai_flags_open_idx ON public.ai_flags (created_at DESC) WHERE reviewed_at IS NULL;

-- RLS on with no policies: only the service role (which bypasses RLS) can read or write.
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_flags ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.activity_log FROM anon, authenticated;
REVOKE ALL ON public.ai_flags FROM anon, authenticated;
