BEGIN;

DO $$
BEGIN
  CREATE TYPE public.enum_site_settings_social_links_account_language AS ENUM ('UA', 'RU');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

ALTER TABLE public.site_settings_social_links
  ADD COLUMN IF NOT EXISTS account_language public.enum_site_settings_social_links_account_language;

WITH account_languages(account_url, account_language) AS (
  VALUES
    ('instagram.com/video.vitannya', 'UA'),
    ('instagram.com/videovitannya.com.ua', 'RU'),
    ('youtube.com/@video.vitannya', 'UA'),
    ('youtube.com/@videovitannya', 'RU')
)
UPDATE public.site_settings_social_links AS social
SET account_language = known.account_language::public.enum_site_settings_social_links_account_language
FROM account_languages AS known
WHERE social.account_language IS NULL
  AND regexp_replace(social.url, '^https?://(www\.)?|/+$', '', 'gi') = known.account_url;

COMMIT;
