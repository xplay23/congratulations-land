ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS published boolean DEFAULT false;
