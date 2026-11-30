BEGIN;

CREATE TABLE IF NOT EXISTS public.payment_settings (
  id serial PRIMARY KEY,
  updated_at timestamptz(3),
  created_at timestamptz(3)
);

CREATE TABLE IF NOT EXISTS public.analytics_settings (
  id serial PRIMARY KEY,
  ga_enabled boolean DEFAULT true,
  measurement_id varchar,
  gtm_enabled boolean DEFAULT true,
  container_id varchar,
  updated_at timestamptz(3),
  created_at timestamptz(3)
);

CREATE TABLE IF NOT EXISTS public.delivery_settings (
  id serial PRIMARY KEY,
  sender_name varchar,
  sender_email varchar,
  bot_username varchar,
  updated_at timestamptz(3),
  created_at timestamptz(3)
);

ALTER TABLE public.platform_limits
  ADD COLUMN IF NOT EXISTS photo_ttl_hours numeric;

COMMIT;
