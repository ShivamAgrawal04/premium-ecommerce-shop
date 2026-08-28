import { fetchOffers } from "@/lib/content-api";
import { PageHeader } from "@/components/layout/page-header";
import { FadeIn } from "@/components/shared/fade-in";
import { OfferCard } from "@/components/offers/offer-card";
import type { Metadata } from "next";
import { generateMetadata as genMeta } from "@/lib/seo";

export const metadata: Metadata = genMeta({
  title: "Offers",
  description: "Special offers and promotions at The Gentleman Store.",
  path: "/offers",
});

export const revalidate = 60;

export default async function OffersPage() {
  const offers = await fetchOffers();

  return (
    <>
      <PageHeader
        title="Special Offers"
        description="Curated offers for the discerning gentleman."
      />
      <div className="px-6 sm:px-10 lg:px-16 xl:px-24 2xl:px-32 pb-20">
        {offers.length === 0 ? (
          <p className="text-center text-muted-foreground">
            No active offers right now. Check back soon.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:gap-8 md:grid-cols-2">
            {offers.map((offer, index) => (
              <FadeIn key={offer.id} delay={index * 0.1}>
                <OfferCard offer={offer} />
              </FadeIn>
            ))}
          </div>
        )}
        <p className="mt-12 text-center text-xs text-muted-foreground/60">
          Coupons stop after their end date. Tap (i) on an offer for terms.
        </p>
      </div>
    </>
  );
}
