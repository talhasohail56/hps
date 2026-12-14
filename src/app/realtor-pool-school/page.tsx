import type { Metadata } from "next";
import { GraduationCap } from "lucide-react";

import { siteConfig } from "@/lib/data/site";
import { AuroraBackground } from "@/components/graphics/AuroraBackground";
import { NoiseOverlay } from "@/components/graphics/NoiseOverlay";
import { GradientOrb } from "@/components/graphics/GradientOrb";
import { RealtorPoolSchoolForm } from "@/components/RealtorPoolSchoolForm";

/*
 * Unlisted partner page for realtors. Shared by direct link only: it is
 * noindex/nofollow, left out of the sitemap, and not linked from the nav,
 * footer or any other page.
 */

const PAGE_URL = `${siteConfig.url}/realtor-pool-school`;
const META_TITLE = "Free Pool School for Your Clients | Hydra Pool Services";
const META_DESCRIPTION =
  "Hydra Pool Services in Frisco, TX is offering free Pool School to your clients. Refer your homeowners, or call or text (214) 233-6803.";

export const metadata: Metadata = {
  title: { absolute: META_TITLE },
  description: META_DESCRIPTION,
  robots: {
    index: false,
    follow: false,
  },
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: META_TITLE,
    description: META_DESCRIPTION,
    url: PAGE_URL,
    siteName: siteConfig.name,
    type: "website",
    images: [{ url: siteConfig.ogImage, width: 1200, height: 630, alt: siteConfig.ogImageAlt }],
  },
  twitter: {
    card: "summary_large_image",
    title: META_TITLE,
    description: META_DESCRIPTION,
    images: [siteConfig.ogImage],
  },
};

export default function RealtorPoolSchoolPage() {
  const tel = `tel:${siteConfig.phone.replace(/[^+\d]/g, "")}`;

  return (
    <>
      {/* ============================================================ */}
      {/*  HERO                                                         */}
      {/* ============================================================ */}
      <section className="relative overflow-hidden bg-gradient-to-b from-hydra-50/60 to-white py-16 md:py-24">
        <AuroraBackground className="opacity-60" />
        <NoiseOverlay />
        <GradientOrb className="top-[-10%] left-[-8%]" size="lg" />
        <GradientOrb className="right-[-6%] bottom-[10%]" size="md" />

        <div className="relative z-10 mx-auto max-w-4xl px-5 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-hydra-100">
              <GraduationCap className="h-8 w-8 text-hydra-600" strokeWidth={1.75} aria-hidden="true" />
            </div>

            <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-hydra-600">
              For Realtors
            </p>

            <h1 className="mt-3 text-balance text-4xl font-extrabold leading-tight tracking-tight text-navy sm:text-5xl">
              Free Pool School for Your Clients
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate sm:text-lg">
              Hydra Pool Services in Frisco, TX is offering free Pool School to
              your clients. Refer your new and existing homeowners to us, and
              we&apos;ll help them settle into their homes without the worry of
              learning pool care on their own.
            </p>

            <p className="mx-auto mt-5 max-w-2xl text-base font-medium leading-relaxed text-navy">
              Slots are limited. Sign up below, or call or text us at{" "}
              <a
                href={tel}
                className="whitespace-nowrap font-semibold text-hydra-600 underline decoration-hydra-300 underline-offset-2 hover:text-hydra-700"
              >
                {siteConfig.phone}
              </a>{" "}
              and we&apos;ll get you scheduled.
            </p>
          </div>
        </div>
      </section>

      {/* ============================================================ */}
      {/*  SIGN-UP FORM                                                 */}
      {/* ============================================================ */}
      <section
        aria-label="Pool School sign-up"
        className="border-t border-border-light bg-white py-12 md:py-16"
      >
        <div className="mx-auto max-w-2xl px-5 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-border-light bg-white p-5 shadow-sm sm:p-8">
            <RealtorPoolSchoolForm />
          </div>
        </div>
      </section>
    </>
  );
}
