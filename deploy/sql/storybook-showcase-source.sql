ALTER TABLE public.showcases
  ADD COLUMN IF NOT EXISTS storybook_source jsonb;
