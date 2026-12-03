-- 041: action type for the admin-only log of dropdown option changes.
--
-- Adding, renaming, re-ordering or deleting a dropdown option (Dropdown Management) is written to
-- recent_activities with action_type 'change_dropdown_option' and category 'system'. The dashboard's
-- Recent Activities card hides the 'system' category, so these rows are for the team only.
-- recent_activities.action_type is a foreign key to activity_action_types, so the code must exist in every
-- database. Until it does the server just fails to write the log row (the dropdown change itself still works).
-- Safe to run twice.

INSERT INTO public.activity_action_types (code, name, description) VALUES
  ('change_dropdown_option', 'Change Dropdown Option', 'Add, rename, re-order or delete a dropdown option (admin log, hidden from the dashboard)')
ON CONFLICT (code) DO NOTHING;
