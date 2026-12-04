-- OPTIONAL: store the category and up to 5 photos in proper columns.
-- Without it the app still works (category is written at the top of the description,
-- extra photos are linked at the bottom). Run once in Supabase SQL Editor.
alter table public.submissions add column if not exists category text;
alter table public.submissions add column if not exists image_urls text[] not null default '{}';
