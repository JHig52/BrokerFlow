export type PlanId = "solo_monthly" | "solo_yearly" | "per_deal" | "team" | "brokerage";

export interface Plan {
  id: PlanId;
  name: string;
  price: number; // in PHP centavos (e.g. 49900 = ₱499)
  interval: "monthly" | "yearly" | "per_deal";
  description: string;
  features: string[];
  badge?: string;
  highlighted?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: "solo_monthly",
    name: "Solo",
    price: 49900,
    interval: "monthly",
    description: "For independent agents managing multiple developers.",
    features: [
      "Up to 50 active deals",
      "Pipeline board (all 8 PH stages)",
      "Document checklist per financing type",
      "Developer inventory feed via PDF/email",
      "Commission calculator (private, device-only)",
      "Follow-up reminders + Viber alerts",
      "Pause up to 2 months/year",
    ],
    highlighted: true,
  },
  {
    id: "solo_yearly",
    name: "Solo (Annual)",
    price: 429900,
    interval: "yearly",
    description: "Save ₱1,689 vs monthly. Billed once per year.",
    features: [
      "Everything in Solo Monthly",
      "2 months free vs monthly billing",
    ],
    badge: "Best Value",
  },
  {
    id: "per_deal",
    name: "Per-Deal",
    price: 19900,
    interval: "per_deal",
    description: "Pay only when a deal closes. No monthly commitment.",
    features: [
      "Unlocks on deal marked Turned Over",
      "Full feature access per deal",
      "No subscription required",
      "Ideal for dry-month flexibility",
    ],
  },
  {
    id: "team",
    name: "Team",
    price: 179900,
    interval: "monthly",
    description: "For brokers managing up to 8 agents.",
    features: [
      "Up to 8 agents",
      "Broker dashboard with full pipeline view",
      "Commission reports across team",
      "Bottom-up agent onboarding",
      "Pause up to 2 months/year",
    ],
  },
  {
    id: "brokerage",
    name: "Brokerage",
    price: 499900,
    interval: "monthly",
    description: "For large brokerages. Unlimited agents.",
    features: [
      "Unlimited agents",
      "Advanced analytics",
      "White-label option",
      "Dedicated support",
      "Custom commission structures",
    ],
  },
];

export function formatPhp(centavos: number): string {
  return `₱${(centavos / 100).toLocaleString("en-PH")}`;
}
