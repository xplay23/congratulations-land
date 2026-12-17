BEGIN;
UPDATE public.services_locales l SET
  title = CASE WHEN COALESCE(l.title, '') IN ('', 'Живой фотоальбом') THEN 'Живий фотоальбом' ELSE l.title END,
  label = CASE WHEN COALESCE(l.label, '') IN ('', 'Живой фотоальбом') THEN 'Живий фотоальбом' ELSE l.label END,
  h1 = CASE WHEN COALESCE(l.h1, '') IN ('', 'Живой фотоальбом') THEN 'Живий фотоальбом' ELSE l.h1 END,
  intro = CASE WHEN COALESCE(l.intro, '') IN ('', 'Первый танец, лето у бабушки, утро в день свадьбы. Соберите из 5–15 фотографий короткий фильм с музыкой и подписями для тех, кто был рядом.', 'Соберите семейный фильм из 5–15 фотографий. Добавьте свою песню, расставьте снимки по порядку и посмотрите первый оживлённый кадр перед оплатой.') THEN 'Перший танець, літо в бабусі, ранок у день весілля. Створіть із 5–15 фотографій короткий фільм із музикою та підписами для тих, хто був поруч.' ELSE l.intro END,
  short_description = CASE WHEN COALESCE(l.short_description, '') IN ('', 'Фильм из семейных снимков с музыкой, переходами и вашими подписями.') THEN 'Фільм із родинних світлин із музикою, переходами й вашими підписами.' ELSE l.short_description END,
  cta_label = CASE WHEN COALESCE(l.cta_label, '') IN ('', 'Создать альбом') THEN 'Створити альбом' ELSE l.cta_label END,
  meta_title = CASE WHEN COALESCE(l.meta_title, '') IN ('', 'Живой фотоальбом из семейных фотографий | VideoVitannya') THEN 'Живий фотоальбом із родинних фотографій | VideoVitannya' ELSE l.meta_title END,
  meta_description = CASE WHEN COALESCE(l.meta_description, '') IN ('', 'Соберите семейный фильм из 5–15 фотографий с музыкой, переходами и подписями. Посмотрите первый оживлённый кадр перед оплатой.') THEN 'Створіть сімейний фільм із 5–15 фотографій з музикою, переходами й підписами. Перегляньте перший оживлений кадр перед оплатою.' ELSE l.meta_description END
FROM public.services s WHERE s.id=l._parent_id AND s.slug='ozhyvyty-fotoalbom' AND l._locale='uk';
UPDATE public.showcases_locales l SET title=v.localized FROM public.showcases s JOIN (VALUES
  ('album-together', 'Счастье в мелочах', 'Щастя в дрібницях'),
  ('album-letters', 'Письма о любви', 'Листи про кохання'),
  ('album-weekend', 'В кругу семьи', 'У родинному колі'),
  ('photo-album-family-film', 'Пять фотографий · демонстрационный фильм', 'П’ять фотографій · демонстраційний фільм')
) v(slug,original,localized) ON v.slug=s.slug WHERE s.id=l._parent_id AND s.kind='photo_album' AND l._locale='uk' AND l.title=v.original;
COMMIT;
