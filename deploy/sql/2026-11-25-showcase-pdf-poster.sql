ALTER TABLE public.showcases
  ADD COLUMN IF NOT EXISTS use_pdf_first_page boolean DEFAULT false;
