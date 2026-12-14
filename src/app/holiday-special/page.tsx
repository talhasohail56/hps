import type { Metadata } from "next";
import { Gift, Phone } from "lucide-react";

import { siteConfig } from "@/lib/data/site";
import { AuroraBackground } from "@/components/graphics/AuroraBackground";
import { NoiseOverlay } from "@/components/graphics/NoiseOverlay";
import { GradientOrb } from "@/components/graphics/GradientOrb";
import { ClaimOfferButton } from "@/components/ClaimOfferButton";
import { HolidayClaimForm } from "@/components/HolidayClaimForm";

const META_TITLE = "Holiday Special: Pay 1 Month, Get Months 2 & 3 Free | Hydra Pool Services";
const META_DESCRIPTION =
  "New customers: sign up before January 1, 2027, pay for month 1 and get months 2 and 3 of pool service free. Frisco & North DFW. Call (214) 233-6803.";

export const metadata: Metadata = {
  title: { absolute: META_TITLE },
  description: META_DESCRIPTION,
  alternates: {
    canonical: `${siteConfig.url}/holiday-special`,
  },
  openGraph: {
    title: META_TITLE,
    description: META_DESCRIPTION,
    url: `${siteConfig.url}/holiday-special`,
    type: "website",
    images: [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: siteConfig.ogImageAlt }],
  },
};

export default function HolidaySpecialPage() {
  return (
    <>
      {/* ============================================================ */}
      {/*  HERO                                                         */}
      {/* ============================================================ */}
      <section className="relative overflow-hidden bg-gradient-to-b from-hydra-50/60 to-white py-20 md:py-28">
        <AuroraBackground className="opacity-60" />
        <NoiseOverlay />
        <GradientOrb className="top-[-10%] left-[-8%]" size="lg" />
        <GradientOrb className="right-[-6%] bottom-[10%]" size="md" />

        <div className="relative z-10 mx-auto max-w-4xl px-5 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-hydra-100">
              <Gift className="h-8 w-8 text-hydra-600" strokeWidth={1.75} aria-hidden="true" />
            </div>

            <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-hydra-600">
              Holiday Special
            </p>

            <h1 className="mt-3 text-balance text-4xl font-extrabold leading-tight tracking-tight text-navy sm:text-5xl">
              Pay for 1 Month, Get Months 2 &amp; 3 Free
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate sm:text-lg">
              Thinking about pausing your pool service during the cold? Or
              thinking of canceling and starting back up in March? Let us help
              you. Pay for your first month and get months 2 and 3 free of
              charge!
            </p>

            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <ClaimOfferButton />

              <a
                href={`tel:${siteConfig.phone.replace(/[^+\d]/g, "")}`}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-hydra-500 bg-white px-8 py-4 text-base font-semibold text-hydra-600 shadow-sm transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md hover:bg-hydra-50/60 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-hydra-500 focus-visible:ring-offset-2"
              >
                <Phone className="h-4 w-4" aria-hidden="true" />
                Call {siteConfig.phone}
              </a>
            </div>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate">
              New customers only. Sign up before January 1, 2027. Pay for
              month 1 with your card on file; months 2 and 3 are free. Covers
              your regular pool service plan only; repairs, parts and add-ons
              are billed as usual. Cannot be combined with other offers.
            </p>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/*  CLAIM FORM                                                   */}
      {/* ============================================================ */}
      <section
        id="claim"
        aria-labelledby="claim-heading"
        className="scroll-mt-24 bg-white py-16 md:py-20 border-t border-border-light"
      >
        <div className="mx-auto max-w-2xl px-5 sm:px-6 lg:px-8">
          <h2 id="claim-heading" className="text-2xl font-bold text-navy md:text-3xl">
            Claim This Offer
          </h2>

          <div className="mt-8 rounded-2xl border border-border-light bg-white p-6 shadow-sm sm:p-8">
            <HolidayClaimForm />
          </div>
        </div>
      </section>
    </>
  );
}
