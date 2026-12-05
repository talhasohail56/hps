import {
  ENTRY_PRICE,
  planEntryPrice,
  PREMIUM_CARE_FLAT_PRICE,
} from "./pricing-tiers";

export interface FAQ {
  id: string;
  question: string;
  /** Feeds the FAQPage JSON-LD — keep prices clean, no tax wording. */
  answer: string;
  /** Shown to customers on the page instead of `answer` when present. */
  displayAnswer?: string;
}

export const faqs: FAQ[] = [
  {
    id: "1",
    question: "What is included in weekly service?",
    answer:
      "Every weekly visit includes surface skimming, floor vacuuming, wall and tile brushing, basket and skimmer cleaning, full chemical testing and balancing, equipment inspection, and a digital visit report with photos. All chemicals are included — you never have to buy or add anything yourself.",
  },
  {
    id: "2",
    question: "Do you provide chemicals?",
    answer:
      "Yes. All chemicals needed to keep your pool balanced are included in every service plan. We bring professional-grade chlorine, acid, alkalinity adjusters, and stabilizers. You never need to purchase or store pool chemicals.",
  },
  {
    id: "3",
    question: "What happens during storms or bad weather?",
    answer:
      "If severe weather prevents a safe visit, we'll notify you and reschedule within the same week when possible. After major storms, we prioritize clearing debris and rebalancing water chemistry to get your pool back to swim-ready condition quickly.",
  },
  {
    id: "4",
    question: "Can you service saltwater pools?",
    answer:
      "Absolutely. We service both traditional chlorine and saltwater pools. For saltwater systems, we also monitor salt levels, inspect the chlorine generator cell, and perform salt cell cleanings as needed.",
  },
  {
    id: "5",
    question: "How do billing and payments work?",
    answer:
      "We keep billing simple and transparent. You'll receive a monthly invoice with a clear breakdown. We accept credit cards and ACH payments, and there are no hidden fees. No contracts, cancel anytime before your next billing date.",
  },
  {
    id: "6",
    question: "How fast can you start service?",
    answer:
      "Most new customers are scheduled within 3 to 5 business days. We'll start with an initial assessment of your pool, set your weekly service day, and begin regular visits right away. If your pool needs extra attention first, we'll let you know during the assessment.",
  },
  {
    id: "7",
    question: "How much does pool service cost in Frisco, TX?",
    answer:
      `Pool service in the Frisco and North DFW area starts at $${ENTRY_PRICE} per month for Chemical Only service. Bi-weekly cleaning starts at $${planEntryPrice(
        "biweekly"
      )} per month, weekly service at $${planEntryPrice(
        "weekly"
      )} per month, and our Premium Care plan with equipment support and priority scheduling is $${PREMIUM_CARE_FLAT_PRICE} per month. All chemicals are included in every plan — you never pay extra for chlorine, acid, or balancers.`,
    displayAnswer:
      `Pool service in the Frisco and North DFW area starts at $${ENTRY_PRICE} per month plus tax for Chemical Only service. Bi-weekly cleaning starts at $${planEntryPrice(
        "biweekly"
      )} per month plus tax, weekly service at $${planEntryPrice(
        "weekly"
      )} per month plus tax, and our Premium Care plan with equipment support and priority scheduling is $${PREMIUM_CARE_FLAT_PRICE} per month plus tax. All chemicals are included in every plan — you never pay extra for chlorine, acid, or balancers.`,
  },
  {
    id: "8",
    question: "What areas do you serve for pool cleaning?",
    answer:
      "We serve Frisco, Plano, McKinney, Allen, Murphy, Prosper, Parker, and The Colony in the North DFW area of Texas. Frisco is our home base, and we provide the same reliable weekly service to all surrounding cities.",
  },
  {
    id: "9",
    question: "Do you have a new-customer offer?",
    answer:
      "Yes. Holiday Special: new customers get months 2 and 3 free when they sign up by January 1, 2027. Applies to all plans. Pay for month 1 with your card on file; months 2 and 3 are free. No minimum commitment. Cannot be combined with other offers. There are no hidden fees. No contracts, cancel anytime before your next billing date.",
  },
];
