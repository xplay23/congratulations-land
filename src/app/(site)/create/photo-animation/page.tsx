import { getVerifiedEmailFromCookie } from "@/lib/session";
import { getPlatformLimits, getPricingConfig } from "@/lib/settings";
import { PhotoAnimationForm } from "@/components/PhotoAnimationOrder";

export default async function CreatePhotoAnimation() {
  const [email, pricing, limits] = await Promise.all([getVerifiedEmailFromCookie(), getPricingConfig(), getPlatformLimits()]);
  const item = pricing.services.photo_animation;
  return <PhotoAnimationForm email={email} price={item.basePriceUah} enabled={item.enabled} retentionDays={limits.orderRetentionDays} />;
}
