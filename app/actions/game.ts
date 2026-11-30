"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { errorFromUnknown } from "@/lib/errors";
import {
  createNextRoundNow,
  forceSettleRound,
  getActiveRound,
  placePrediction,
} from "@/lib/services/game-service";
import { writeAdminLog } from "@/lib/services/admin-service";
import { predictionSchema } from "@/lib/validation";

export interface PredictionResult {
  ok: boolean;
  message: string;
  balance?: number;
  predictionId?: string;
}

export async function placePredictionAction(input: {
  roundId: string;
  color: "red" | "green" | "violet";
  amount: number;
}): Promise<PredictionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Your session expired. Please sign in again." };

  const parsed = predictionSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid prediction" };
  }
  try {
    const result = await placePrediction(user._id, parsed.data);
    revalidatePath("/dashboard");
    revalidatePath("/game");
    revalidatePath("/history");
    revalidatePath("/wallet");
    revalidatePath("/profile");
    return {
      ok: true,
      message: `Prediction placed on ${parsed.data.color}`,
      balance: result.balance,
      predictionId: result.prediction._id,
    };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function getWalletSnapshotAction(): Promise<{ coins: number | null }> {
  const user = await getCurrentUser();
  if (!user) return { coins: null };
  return { coins: user.coins };
}

export async function getActiveRoundAction() {
  return getActiveRound();
}

export async function claimBonusRefreshAction(): Promise<void> {
  await requireUser();
  revalidatePath("/dashboard");
  revalidatePath("/wallet");
}

export async function adminForceSettleAction(roundId: string): Promise<{ ok: boolean; message: string }> {
  const user = await requireUser();
  if (user.role !== "admin") return { ok: false, message: "Unauthorized" };
  try {
    const result = await forceSettleRound(roundId, user._id);
    await writeAdminLog(user._id, user.email, "force_settle_round", `Round #${result.roundNo} → ${result.result}`, "gameRound", roundId);
    revalidatePath("/admin");
    revalidatePath("/admin/rounds");
    revalidatePath("/dashboard");
    return {
      ok: true,
      message: `Round #${result.roundNo} settled: ${result.result.toUpperCase()}`,
    };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function adminCreateRoundAction(): Promise<{ ok: boolean; message: string }> {
  const user = await requireUser();
  if (user.role !== "admin") return { ok: false, message: "Unauthorized" };
  try {
    const round = await createNextRoundNow(user._id);
    await writeAdminLog(user._id, user.email, "create_round", `Round #${round.roundNo} created manually`, "gameRound", round._id);
    revalidatePath("/admin");
    revalidatePath("/admin/rounds");
    revalidatePath("/dashboard");
    return { ok: true, message: `Round #${round.roundNo} created` };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}
