import { PhotoAnimationReview } from "@/components/PhotoAnimationOrder";

export default async function PhotoOrderPage({ params }: { params: Promise<{id:string}> }) {
  return <PhotoAnimationReview id={(await params).id} />;
}
