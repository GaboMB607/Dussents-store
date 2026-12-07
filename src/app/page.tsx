import { HeroSection } from "@/components/sections/HeroSection";
import { DeliveryMethods } from "@/components/sections/DeliveryMethods";
import { Catalog } from "@/components/commerce/Catalog";
import { PaymentMethods } from "@/components/sections/PaymentMethods";
import { HowItWorks } from "@/components/sections/HowItWorks";
import { ReviewsMarquee } from "@/components/sections/ReviewsMarquee";
import { FaqSection } from "@/components/sections/FaqSection";
import { RecentTransactions } from "@/components/sections/RecentTransactions";
import { ActivityTicker } from "@/components/sections/ActivityTicker";
import { getActivity, getApprovedReviews, getCatalog } from "@/server/services";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [catalog, reviews, activity] = await Promise.all([getCatalog(), getApprovedReviews(), getActivity(8)]);
  return (
    <>
      <HeroSection deliveredClaim={catalog.settings.deliveredRobuxClaim} supportHours={catalog.settings.supportHours} />
      <ActivityTicker initial={activity} />
      <DeliveryMethods />
      <Catalog />
      <PaymentMethods />
      <HowItWorks />
      <ReviewsMarquee reviews={reviews} />
      <FaqSection faqs={catalog.faqs} supportHours={catalog.settings.supportHours} />
      <RecentTransactions initial={activity} />
    </>
  );
}
