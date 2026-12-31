-- The plan of a year: the year a reader's goal is for, and the year a book is planned in.
-- Both may be empty, so versions of the app that do not know them keep saving as before.
-- A planned book that was not opened yet is saved as 'paused' at page 0, which every version can show.

alter table public.reader_settings add column goal_year smallint check (goal_year between 2026 and 2200);
alter table public.shelf add column plan_year smallint check (plan_year between 2026 and 2200);
