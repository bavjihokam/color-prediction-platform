/**
 * Client-safe UPI sandbox product catalogue.
 * Kept separate from `payment-service` so browser bundles never pull in
 * Node-only modules (mongodb, bcrypt, crypto) through this shared constant.
 */
export const UPI_PRODUCT_PACKS = [
  { id: "sub_micro", name: "Basic VIP Badge (30 days)", amountInr: 10, type: "subscription" },
  { id: "sub_std", name: "Pro Analytics Pass (30 days)", amountInr: 50, type: "subscription" },
  { id: "sub_plus", name: "Premium Tier Access (90 days)", amountInr: 100, type: "subscription" },
  { id: "prod_enterprise", name: "Platform Supporter Pack", amountInr: 500, type: "digital_product" },
] as const;

export type UpiProductId = (typeof UPI_PRODUCT_PACKS)[number]["id"];
