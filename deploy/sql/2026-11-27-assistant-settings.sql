BEGIN;

CREATE TABLE IF NOT EXISTS public.assistant_settings (
  id serial PRIMARY KEY,
  enabled boolean DEFAULT true,
  support_url varchar DEFAULT '/kontakty',
  updated_at timestamptz(3),
  created_at timestamptz(3)
);

CREATE TABLE IF NOT EXISTS public.assistant_settings_locales (
  id serial PRIMARY KEY,
  greeting varchar,
  _locale public.enum__locales NOT NULL,
  _parent_id integer NOT NULL,
  CONSTRAINT assistant_settings_locales_parent_id_fk
    FOREIGN KEY (_parent_id) REFERENCES public.assistant_settings (id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS assistant_settings_locales_locale_parent_id_unique
  ON public.assistant_settings_locales (_locale, _parent_id);

CREATE TABLE IF NOT EXISTS public.assistant_settings_faq (
  id varchar PRIMARY KEY,
  _order integer NOT NULL,
  _parent_id integer NOT NULL,
  CONSTRAINT assistant_settings_faq_parent_id_fk
    FOREIGN KEY (_parent_id) REFERENCES public.assistant_settings (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS assistant_settings_faq_order_idx ON public.assistant_settings_faq (_order);
CREATE INDEX IF NOT EXISTS assistant_settings_faq_parent_id_idx ON public.assistant_settings_faq (_parent_id);

CREATE TABLE IF NOT EXISTS public.assistant_settings_faq_locales (
  id serial PRIMARY KEY,
  question varchar NOT NULL,
  answer varchar NOT NULL,
  _locale public.enum__locales NOT NULL,
  _parent_id varchar NOT NULL,
  CONSTRAINT assistant_settings_faq_locales_parent_id_fk
    FOREIGN KEY (_parent_id) REFERENCES public.assistant_settings_faq (id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS assistant_settings_faq_locales_locale_parent_id_unique
  ON public.assistant_settings_faq_locales (_locale, _parent_id);

COMMIT;
