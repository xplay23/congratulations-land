ALTER TYPE public.enum_showcases_kind ADD VALUE IF NOT EXISTS 'photo_animation';

BEGIN;

ALTER TABLE public.showcases ADD COLUMN IF NOT EXISTS original_photo_url varchar;

WITH samples(photo_id, photo_slug, title_en, title_ru, sort_order) AS (
  VALUES
    ('8317785', 'grandparents-and-their-grandchildren-on-the-floor', 'Grandparents and grandchildren', 'Бабушка, дедушка и внуки', 10),
    ('6712046', 'couple-wearing-knitted-caps', 'A winter portrait', 'Зимний портрет пары', 20),
    ('5961557', 'a-family-sitting-on-brown-field', 'A family in the field', 'Семья в поле', 30),
    ('34193850', 'romantic-couple-dancing-in-front-of-brick-building', 'A dance for two', 'Танец вдвоём', 40),
    ('10954877', 'close-up-photo-of-beautiful-woman-in-white-shirt', 'A portrait in soft light', 'Портрет в мягком свете', 50),
    ('15927094', 'a-close-up-of-a-young-woman-with-brown-eyes', 'A close-up portrait', 'Портрет крупным планом', 60)
),
inserted AS (
  INSERT INTO public.showcases (slug, kind, service_id, sort_order, featured_on_home, media_url, poster_url, original_photo_url)
  SELECT
    'photo-animation-pexels-' || photo_id,
    'photo_animation',
    (SELECT id FROM public.services WHERE slug = 'ozhyvyty-foto'),
    sort_order,
    true,
    '/samples/photo-animation/' || photo_id || '.mp4',
    '/samples/photo-animation/' || photo_id || '.webp',
    'https://www.pexels.com/photo/' || photo_slug || '-' || photo_id || '/'
  FROM samples
  ON CONFLICT (slug) DO NOTHING
  RETURNING id, slug
)
INSERT INTO public.showcases_locales (title, _locale, _parent_id)
SELECT translations.title, translations.locale::public._locales, inserted.id
FROM inserted
JOIN samples ON inserted.slug = 'photo-animation-pexels-' || samples.photo_id
CROSS JOIN LATERAL (VALUES (samples.title_en, 'uk'), (samples.title_ru, 'ru')) AS translations(title, locale);

UPDATE public.showcases_locales AS locale
SET title = titles.localized_title
FROM public.showcases AS showcase
JOIN (VALUES
  ('8317785', 'Grandparents and grandchildren', 'Бабуся, дідусь і онуки'),
  ('6712046', 'A winter portrait', 'Зимовий портрет пари'),
  ('5961557', 'A family in the field', 'Родина в полі'),
  ('34193850', 'A dance for two', 'Танець удвох'),
  ('10954877', 'A portrait in soft light', 'Портрет у м’якому світлі'),
  ('15927094', 'A close-up portrait', 'Портрет крупним планом')
) AS titles(photo_id, previous_title, localized_title)
  ON showcase.slug = 'photo-animation-pexels-' || titles.photo_id
WHERE locale._parent_id = showcase.id
  AND locale._locale = 'uk'
  AND locale.title = titles.previous_title;

UPDATE public.showcases_locales AS locale
SET audience_note = notes.note
FROM public.showcases AS showcase
CROSS JOIN (VALUES
  ('uk', 'Під час оживлення фото можливі помилки анімації. У цьому прикладі моргання виглядає неприродно. Якщо перший ролик вам не підійде, можна один раз безкоштовно згенерувати його повторно.'),
  ('ru', 'При оживлении фото возможны ошибки анимации. В этом примере моргание выглядит неестественно. Если первый ролик вам не подойдёт, его можно один раз сгенерировать заново бесплатно.')
) AS notes(locale_code, note)
WHERE locale._parent_id = showcase.id
  AND showcase.slug = 'photo-animation-pexels-15927094'
  AND locale._locale = notes.locale_code::public._locales
  AND locale.audience_note IS NULL;

COMMIT;
