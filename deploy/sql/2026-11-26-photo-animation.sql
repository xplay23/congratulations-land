BEGIN;

DO $$
BEGIN
  CREATE TYPE public.enum_photo_animation_settings_resolution AS ENUM ('720p', '1080p');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  CREATE TYPE public.enum_photo_animation_settings_duration_seconds AS ENUM ('4', '6', '8');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS public.photo_animation_settings (
  id serial PRIMARY KEY,
  encrypted_fal_key varchar,
  model varchar NOT NULL DEFAULT 'veo-lite',
  resolution public.enum_photo_animation_settings_resolution NOT NULL DEFAULT '1080p',
  duration_seconds public.enum_photo_animation_settings_duration_seconds NOT NULL DEFAULT '4',
  regenerations numeric DEFAULT 1,
  decision_hours numeric DEFAULT 48,
  reminder_hours numeric DEFAULT 24,
  refusal_limit numeric DEFAULT 2,
  expiry_limit numeric DEFAULT 2,
  limit_days numeric DEFAULT 30,
  updated_at timestamptz(3),
  created_at timestamptz(3)
);

ALTER TABLE public.photo_animation_settings ALTER COLUMN model DROP DEFAULT;
ALTER TABLE public.photo_animation_settings ALTER COLUMN model TYPE varchar USING model::text;
ALTER TABLE public.photo_animation_settings ALTER COLUMN model SET DEFAULT 'veo-lite';
DROP TYPE IF EXISTS public.enum_photo_animation_settings_model;

ALTER TABLE public.photo_animation_settings
  ADD COLUMN IF NOT EXISTS default_prompt varchar DEFAULT 'Animate this photo.';

UPDATE public.services
SET base_price_uah = 50, updated_at = now()
WHERE service_key = 'photo_animation' AND base_price_uah = 149;

UPDATE public.services_pricing_tiers AS tier
SET price_uah = 50
FROM public.services AS service
WHERE tier._parent_id = service.id AND service.service_key = 'photo_animation'
  AND tier.key = 'single' AND tier.price_uah = 149;

COMMIT;
