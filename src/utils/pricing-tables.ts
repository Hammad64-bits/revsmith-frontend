export interface PricingTableConfig {
  agents: string;
  conversations: string;
  actions: string;
}

export const PRICING_TABLE_IDS: PricingTableConfig = {
  agents: process.env.NEXT_PUBLIC_PT_AGENTS || "",
  conversations: process.env.NEXT_PUBLIC_PT_CONVERSATIONS || "", // Replace with actual ID
  actions: process.env.NEXT_PUBLIC_PT_ACTIONS || "",
};

export const DEFAULT_PRICING_TABLE_ID = process.env.NEXT_PUBLIC_PT_DEFAULT || "";

export const STRIPE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ""; 