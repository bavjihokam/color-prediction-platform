"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { errorFromUnknown } from "@/lib/errors";
import { confirmDemoOrder, createDemoOrder } from "@/lib/services/coin-order-service";
import type { CoinPackId } from "@/lib/constants";

export interface CoinActionResult {
  ok: boolean;
  message: string;
  qrDataUrl?: string;
  orderId?: string;
  balance?: number;
  coins?: number;
}

export async function createDemoOrderAction(packId: CoinPackId): Promise<CoinActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in first" };
  try {
    const { order, qrDataUrl } = await createDemoOrder(user._id, packId);
    revalidatePath("/buy-coins");
    revalidatePath("/wallet");
    return {
      ok: true,
      message: "Demo QR created — no real payment is involved",
      qrDataUrl,
      orderId: order._id,
      coins: order.coins,
    };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function confirmDemoOrderAction(orderId: string): Promise<CoinActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in first" };
  try {
    const result = await confirmDemoOrder(user._id, orderId);
    revalidatePath("/buy-coins");
    revalidatePath("/wallet");
    revalidatePath("/dashboard");
    revalidatePath("/admin/orders");
    return {
      ok: true,
      message: `+${result.coins} demo coins credited to your wallet`,
      balance: result.balance,
      coins: result.coins,
    };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}
