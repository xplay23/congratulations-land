import type { CmsBlock, CmsReviewItem } from "@/lib/cms-content";
import { HomePageClient } from "@/components/HomePageClient";
import { RenderBlocks } from "@/components/RenderBlocks";
import {
  getCmsHomeTemplate,
  getCmsPosts,
  getCmsReviews,
  getCmsServices,
  getCmsShowcases,
} from "@/lib/cms-content";
import { getServerLocale } from "@/lib/page-helpers";

function russianHomeSections(
  sections: CmsBlock[],
  reviews: CmsReviewItem[],
): CmsBlock[] {
  const reviewBlock = sections.find((block) => block.blockType === "reviews");
  const blogBlock = sections.find((block) => block.blockType === "blog-grid");

  return [
    {
      id: "ru-home-hero",
      blockType: "hero",
      heading: "Персональные подарки для детей и близких",
      subtitle: "Поздравление с именем, сказка про вашего ребёнка или любимое фото, которое оживает.",
      showQuickPicker: false,
    },
    {
      id: "ru-home-gifts",
      blockType: "services-catalog",
      heading: "Подарки",
      showUpcoming: false,
    },
    {
      id: "ru-home-examples",
      blockType: "live-demos",
      heading: "Примеры подарков",
      defaultTab: "video",
    },
    {
      id: "ru-home-steps",
      blockType: "steps",
      heading: "Как заказать",
      columns: 3,
      steps: [
        { title: "Добавьте свои детали", description: "Выберите подарок и заполните форму." },
        { title: "Посмотрите результат", description: "Предпросмотр доступен до оплаты." },
        { title: "Получите подарок", description: "После оплаты скачайте файл со страницы заказа." },
      ],
    },
    {
      id: "ru-home-reviews",
      blockType: "reviews",
      heading: "Отзывы",
      mode: reviewBlock?.mode ?? "all",
      limit: 3,
      reviews: (reviewBlock?.reviews ?? reviews).slice(0, 3),
    },
    {
      id: "ru-home-faq",
      blockType: "faq",
      heading: "Частые вопросы",
      layout: "accordion",
      items: [
        {
          question: "Что я увижу до оплаты?",
          answer: "Для видео вы увидите ролик со звуком, для сказки — обложку и первые две иллюстрированные страницы. Для оживления фото можно посмотреть варианты анимации.",
        },
        {
          question: "Что будет с загруженными фото?",
          answer: "При загрузке мы удаляем метаданные, в том числе геолокацию. Срок хранения исходного фото зависит от выбранной услуги.",
        },
        {
          question: "Как я получу подарок?",
          answer: "Готовый файл можно скачать со страницы заказа. Ссылку на заказ отправим на почту.",
        },
        {
          question: "Нужно ли оформлять подписку?",
          answer: "Нет. Вы платите один раз за выбранный подарок.",
        },
      ],
    },
    {
      id: "ru-home-blog",
      blockType: "blog-grid",
      heading: "Из блога",
      viewAllLabel: "Все статьи",
      limit: blogBlock?.limit ?? 3,
    },
  ];
}

export default async function HomePage() {
  const locale = await getServerLocale();
  const [homeTemplate, services, showcases, reviews, posts] = await Promise.all([
    getCmsHomeTemplate(locale),
    getCmsServices(locale),
    getCmsShowcases(locale),
    getCmsReviews(),
    getCmsPosts(locale),
  ]);

  const isRussianHome = locale === "ru";
  const sections = isRussianHome
    ? russianHomeSections(homeTemplate.sections, reviews)
    : homeTemplate.sections;

  if (sections.length > 0) {
    return (
      <div className="pb-12">
        <RenderBlocks
          blocks={sections}
          compactHome={isRussianHome}
          services={services}
          showcases={showcases}
          articles={posts}
        />
      </div>
    );
  }

  return (
    <HomePageClient
      showcases={showcases}
      reviews={reviews.slice(0, 4)}
      articles={posts.slice(0, 3)}
    />
  );
}
