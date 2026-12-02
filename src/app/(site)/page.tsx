import { HomeRedesign } from "@/components/HomeRedesign";
import {
  getCmsHomeTemplate,
  getCmsPosts,
  getCmsReviews,
  getCmsServices,
  getCmsShowcases,
} from "@/lib/cms-content";
import { getServerLocale } from "@/lib/page-helpers";
import { getStorybookPublicConfig } from "@/lib/storybook/config";

export default async function HomePage() {
  const locale = await getServerLocale();
  const [homeTemplate, showcases, reviews, posts, services, storybookConfig] =
    await Promise.all([
      getCmsHomeTemplate(locale),
      getCmsShowcases(locale),
      getCmsReviews(),
      getCmsPosts(locale),
      getCmsServices(locale),
      getStorybookPublicConfig(),
    ]);

  return (
    <HomeRedesign
      homeTemplate={homeTemplate}
      showcases={showcases}
      reviews={reviews}
      articles={posts}
      services={services}
      storybookStyles={storybookConfig.styles}
    />
  );
}
