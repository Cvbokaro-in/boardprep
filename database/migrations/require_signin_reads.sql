-- Stop strangers reading these tables straight from Supabase with the public (anon) key.
--
-- Found by asking the live database which policies apply to the "anon" role. These four allowed it:
--   announcements   "Anyone can read announcements"               anon + authenticated
--   papers          "Allow public read for papers metadata"       anon + authenticated
--   qotd            "Anyone can read active qotd"                 anon + authenticated
--   revision_sheets "Anyone can read revision sheets metadata"    anon + authenticated
--
-- The app is not affected: the server reads all four tables with the service-role key (which skips these policies) and the
-- browser never queries them directly. Signed-in users keep reading through the policies that already exist for them:
--   announcements -> "Anyone authenticated can view active announcements", "Teachers can view all announcements"
--   papers        -> "Students can read paper listings", "Students can read papers metadata"
--   qotd          -> "Anyone can read published QOTD"
--   revision_sheets -> the same policy, now limited to signed-in users (altered below, not dropped)
--
-- Safe to run more than once.

DROP POLICY IF EXISTS "Anyone can read announcements" ON public.announcements;
DROP POLICY IF EXISTS "Allow public read for papers metadata" ON public.papers;
DROP POLICY IF EXISTS "Anyone can read active qotd" ON public.qotd;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'revision_sheets' AND policyname = 'Anyone can read revision sheets metadata'
  ) THEN
    ALTER POLICY "Anyone can read revision sheets metadata" ON public.revision_sheets TO authenticated;
  END IF;
END $$;

-- Belt and braces: take the table-level read right away from the anon role as well.
REVOKE SELECT ON public.announcements, public.papers, public.revision_sheets FROM anon;
