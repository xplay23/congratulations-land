BEGIN;

ALTER TABLE public.payment_settings
  ADD COLUMN IF NOT EXISTS support_enabled boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS support_email varchar DEFAULT 'help@videovitannya.com.ua',
  ADD COLUMN IF NOT EXISTS support_telegram_url varchar,
  ADD COLUMN IF NOT EXISTS reviews_enabled boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS reviews_trustpilot_url varchar;

CREATE TABLE IF NOT EXISTS public.payment_settings_locales (
  support_heading varchar,
  support_description varchar,
  reviews_heading varchar,
  reviews_description varchar,
  reviews_button_label varchar,
  id serial PRIMARY KEY,
  _locale public._locales NOT NULL,
  _parent_id integer NOT NULL,
  CONSTRAINT payment_settings_locales_parent_id_fk
    FOREIGN KEY (_parent_id) REFERENCES public.payment_settings(id) ON DELETE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS payment_settings_locales_locale_parent_id_unique
  ON public.payment_settings_locales (_locale, _parent_id);

COMMIT;
