-- 042: the activity log can only be written by the server, and a signed consent gets a log row.
--
-- 1. New action type 'sign_consent': a consent signed on the public link (no sign-in), written by the server with
--    category 'system', so it shows only to the team (the dashboard card hides 'system'). The older
--    'user_consent_given' never got a row for a public signing (the logger skips a request without a user).
-- 2. recent_activities could be edited or added to by any signed-in user through the data API, for rows under their
--    own id (policies "Authenticated users can insert activities" and "Users can update their own activities", plus
--    write privileges for anon and authenticated). The server writes with the service key and the client only reads
--    (the dashboard card and its realtime feed), so both policies go and the write privileges are taken away.
--    Nothing for a user to write means nobody can change or hide a row of the trail.
-- Safe to run twice.

INSERT INTO public.activity_action_types (code, name, description) VALUES
  ('sign_consent', 'Sign Consent', 'A consent document signed on the public link (team log, hidden from the dashboard)')
ON CONFLICT (code) DO NOTHING;

DROP POLICY IF EXISTS "Authenticated users can insert activities" ON public.recent_activities;
DROP POLICY IF EXISTS "Users can update their own activities" ON public.recent_activities;

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.recent_activities FROM anon, authenticated;
