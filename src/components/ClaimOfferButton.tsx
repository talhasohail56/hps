"use client";

import { Gift } from "lucide-react";
import { FestiveLights } from "@/components/FestiveLights";
import { CLAIM_FIRST_FIELD_ID } from "@/components/HolidayClaimForm";

/*
 * "Claim This Offer" — scrolls to the claim form and focuses its first
 * field. It is a plain in-page link, so it still jumps to the form if
 * scripts have not loaded.
 */
export function ClaimOfferButton() {
  function handleClick(e: React.MouseEvent<HTMLAnchorElement>) {
    const field = document.getElementById(CLAIM_FIRST_FIELD_ID);
    const section = document.getElementById("claim");
    if (!field || !section) return;

    e.preventDefault();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    field.focus({ preventScroll: true });
    history.replaceState(null, "", "#claim");
  }

  return (
    <a
      href="#claim"
      onClick={handleClick}
      className="relative inline-flex items-center justify-center gap-2 rounded-xl bg-hydra-500 px-8 py-4 text-base font-semibold text-white shadow-lg shadow-hydra-500/25 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-xl hover:shadow-hydra-500/30 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-hydra-500 focus-visible:ring-offset-2"
    >
      <FestiveLights
        variant="onBlue"
        perEdge={7}
        ornaments={[
          { left: "11px", drop: 12 },
          { left: "58%", drop: 5 },
          { right: "11px", drop: 16 },
        ]}
      />
      <Gift className="h-4 w-4" aria-hidden="true" />
      Claim This Offer
    </a>
  );
}
