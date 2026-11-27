import { getVerifiedEmailFromCookie } from "@/lib/session";
import { getPricingConfig } from "@/lib/settings";
import { PhotoAnimationForm } from "@/components/PhotoAnimationOrder";

export default async function CreatePhotoAnimation() {
  const [email, pricing] = await Promise.all([getVerifiedEmailFromCookie(), getPricingConfig()]);
  const item = pricing.services.photo_animation;
  return <PhotoAnimationForm email={email} price={item.basePriceUah} enabled={item.enabled} />;
}
