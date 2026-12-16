-- 043: a database built from these files gets the same triggers on jobseeker_profiles as the live ones (none of these three).
--
-- Migration 002 creates three triggers on public.jobseeker_profiles (insert, update of user_id, delete) that call
-- public.update_user_has_profile_on_profile_change(). The four live databases never had them (only the function, which
-- nothing calls there), and the server sets the account's hasProfile flag itself after a create and after a delete.
-- In a database built from the files the delete trigger stops every delete with "column reference user_id is
-- ambiguous" (the function's variable has the column's name), so deleting a jobseeker profile failed with a 500.
-- The function stays (production has it, the schema comparison expects it); only the triggers go.
-- A no-op on the four live databases (the triggers are absent there). Safe to run twice.

DROP TRIGGER IF EXISTS trg_jobseeker_profile_insert ON public.jobseeker_profiles;
DROP TRIGGER IF EXISTS trg_jobseeker_profile_update ON public.jobseeker_profiles;
DROP TRIGGER IF EXISTS trg_jobseeker_profile_delete ON public.jobseeker_profiles;
