/** Shared demo coin packs. Safe to import from client and server code. */
export const COIN_PACKS = [
  { id: "starter", label: "Starter", coins: 250, demoPrice: 5, bonus: 0 },
  { id: "popular", label: "Popular", coins: 600, demoPrice: 10, bonus: 100 },
  { id: "mega", label: "Mega", coins: 1500, demoPrice: 25, bonus: 300 },
] as const;

export type CoinPackId = (typeof COIN_PACKS)[number]["id"];
