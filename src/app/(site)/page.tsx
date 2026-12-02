import { HomeRedesign } from "@/components/HomeRedesign";
import {
  getCmsPosts,
  getCmsReviews,
  getCmsShowcases,
} from "@/lib/cms-content";
import { getServerLocale } from "@/lib/page-helpers";

export default async function HomePage() {
  const locale = await getServerLocale();
  const [showcases, reviews, posts] = await Promise.all([
    getCmsShowcases(locale),
    getCmsReviews(),
    getCmsPosts(locale),
  ]);

  return (
    <HomeRedesign
      showcases={showcases}
      reviews={reviews}
      articles={posts}
    />
  );
}
