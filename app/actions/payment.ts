"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { errorFromUnknown } from "@/lib/errors";
import {
  createCoinRequest,
  createPaymentOrder,
  resolveCoinRequest,
  verifyAndProcessSandboxPayment,
  type UpiProductId,
} from "@/lib/services/payment-service";

export interface ServerActionResult {
  ok: boolean;
  message: string;
  data?: any;
}

export async function createPaymentOrderAction(productId: UpiProductId): Promise<ServerActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in first" };
  try {
    const result = await createPaymentOrder(user._id, productId);
    return {
      ok: true,
      message: "UPI sandbox payment order initialized",
      data: result,
    };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function processPaymentAction(
  orderId: string,
  signature: string,
  timestamp: number,
  simulatedSuccess: boolean,
): Promise<ServerActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in first" };
  try {
    const res = await verifyAndProcessSandboxPayment(orderId, signature, timestamp, simulatedSuccess);
    revalidatePath("/payment/products");
    revalidatePath("/wallet");
    revalidatePath("/admin/payments");
    return {
      ok: res.ok,
      message: res.message,
      data: res,
    };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function submitCoinRequestAction(amount: number, reason: string): Promise<ServerActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in first" };
  try {
    const request = await createCoinRequest(user._id, amount, reason);
    revalidatePath("/buy-coins");
    revalidatePath("/admin/coin-requests");
    return {
      ok: true,
      message: `Coin request for ${amount} virtual coins submitted to Admin`,
      data: request,
    };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function resolveCoinRequestAction(
  requestId: string,
  action: "approved" | "rejected",
  note?: string,
): Promise<ServerActionResult> {
  try {
    const admin = await requireAdmin();
    const result = await resolveCoinRequest(requestId, action, admin._id, admin.email, note);
    revalidatePath("/admin/coin-requests");
    revalidatePath("/admin/users");
    revalidatePath("/buy-coins");
    return {
      ok: true,
      message: `Request #${requestId.slice(-6)} ${action.toUpperCase()}`,
      data: result,
    };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}
