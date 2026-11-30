BEGIN;

UPDATE public.services
SET updated_at = now()
WHERE service_key = 'photo_animation';

UPDATE public.services_locales AS locale
SET badge = regexp_replace(locale.badge, ' • (Скоро|Coming soon)$', '', 'i'),
    hero_footnote = CASE locale._locale::text
      WHEN 'ru' THEN 'Посмотрите ролик перед оплатой.'
      ELSE 'Перегляньте ролик перед списанням коштів.'
    END
FROM public.services AS service
WHERE locale._parent_id = service.id AND service.service_key = 'photo_animation'
  AND (locale.badge ~* ' • (Скоро|Coming soon)$' OR locale.hero_footnote ~* 'формат .{0,20} до запуск|формат готовится к запуск');

UPDATE public.services_sections AS section
SET title = CASE WHEN section._order = 2
      THEN CASE section._locale::text WHEN 'ru' THEN 'Как оформить заказ' ELSE 'Як оформити замовлення' END
      ELSE CASE section._locale::text WHEN 'ru' THEN 'Стоимость и получение' ELSE 'Вартість та отримання' END END,
    text = CASE WHEN section._order = 4
      THEN CASE section._locale::text
        WHEN 'ru' THEN 'Готовый ролик можно скачать или отправить себе в Telegram.'
        ELSE 'Готовий ролик можна завантажити або надіслати собі в Telegram.' END
      ELSE section.text END
FROM public.services AS service
WHERE section._parent_id = service.id AND service.service_key = 'photo_animation'
  AND (section._order = 2 OR section._order = 4);

UPDATE public.services_sections_steps AS step
SET step = CASE step._locale::text
    WHEN 'ru' THEN CASE step._order
      WHEN 1 THEN 'Загрузите фото и подтвердите блокировку суммы на карте.'
      WHEN 2 THEN 'Посмотрите ролик и при необходимости повторите генерацию.'
      WHEN 3 THEN 'Выберите ролик и оплатите его или отмените заказ, чтобы снять блокировку.'
    END
    ELSE CASE step._order
      WHEN 1 THEN 'Завантажте фото й підтвердьте резервування суми на картці.'
      WHEN 2 THEN 'Перегляньте ролик і за потреби повторіть створення.'
      WHEN 3 THEN 'Виберіть ролик і підтвердьте списання або скасуйте замовлення, щоб зняти резерв.'
    END END
FROM public.services_sections AS section
JOIN public.services AS service ON service.id = section._parent_id
WHERE step._parent_id = section.id AND service.service_key = 'photo_animation'
  AND section._order = 2 AND step._order BETWEEN 1 AND 3;

UPDATE public.services_blocks_faq_items AS item
SET question = CASE item._locale::text WHEN 'ru' THEN 'Когда удаляется исходное фото?' ELSE 'Коли видаляється вихідне фото?' END,
    answer = CASE item._locale::text
      WHEN 'ru' THEN 'Исходник удаляется после вашего решения, завершения последней попытки или истечения срока заказа.'
      ELSE 'Вихідний знімок видаляється після вибору ролика, відмови, останньої спроби або спливу строку замовлення.' END
FROM public.services_blocks_faq AS faq
JOIN public.services AS service ON service.id = faq._parent_id
WHERE item._parent_id = faq.id AND service.service_key = 'photo_animation'
  AND item.answer ~* '(оживление фото сейчас готовится|оживлення фото вже в підготовці)';

UPDATE public.showcases_locales
SET label = trim(regexp_replace(label, U&'(\+01F1FA\+01F1E6|\+01F1F7\+01F1FA)[[:blank:]]*', '', 'g')),
    badge = trim(regexp_replace(badge, U&'(\+01F1FA\+01F1E6|\+01F1F7\+01F1FA)[[:blank:]]*', '', 'g'))
WHERE label ~ U&'(\+01F1FA\+01F1E6|\+01F1F7\+01F1FA)' OR badge ~ U&'(\+01F1FA\+01F1E6|\+01F1F7\+01F1FA)';

COMMIT;
