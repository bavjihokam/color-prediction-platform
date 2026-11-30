"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { AppError, errorFromUnknown } from "@/lib/errors";
import {
  toggleUserStatus,
  updateGameSettings,
  writeAdminLog,
} from "@/lib/services/admin-service";
import { adjustUserCoins } from "@/lib/services/wallet-service";
import { settingsSchema } from "@/lib/validation";
import type { ActionState } from "./auth";

function assertAdmin(user: { role: string }) {
  if (user.role !== "admin") throw new AppError("Unauthorized", "FORBIDDEN", 403);
}

export async function adjustCoinsAction(formData: FormData): Promise<ActionState> {
  try {
    const admin = await requireUser();
    assertAdmin(admin);
    const userId = String(formData.get("userId") ?? "");
    const amount = Number(formData.get("amount"));
    const description = String(formData.get("description") ?? "");
    if (!userId) throw new AppError("User is required", "INVALID_INPUT");
    const result = await adjustUserCoins(userId, amount, description, admin._id);
    await writeAdminLog(
      admin._id,
      admin.email,
      "adjust_coins",
      `${amount > 0 ? "+" : ""}${amount} coins — ${description}`,
      "user",
      userId,
    );
    revalidatePath("/admin/users");
    revalidatePath("/admin/transactions");
    revalidatePath("/admin");
    return { ok: true, message: `Balance updated to ${result.balance} coins` };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function toggleUserStatusAction(userId: string): Promise<ActionState> {
  try {
    const admin = await requireUser();
    assertAdmin(admin);
    const result = await toggleUserStatus(userId, admin._id, admin.email);
    revalidatePath("/admin/users");
    revalidatePath("/admin");
    return { ok: true, message: result.isActive ? "User activated" : "User suspended" };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function updateSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireUser();
  assertAdmin(admin);
  const parsed = settingsSchema.safeParse({
    roundDurationSec: formData.get("roundDurationSec"),
    minBet: formData.get("minBet"),
    maxBet: formData.get("maxBet"),
    welcomeBonus: formData.get("welcomeBonus"),
    dailyBonus: formData.get("dailyBonus"),
    probabilities: {
      red: formData.get("probRed"),
      green: formData.get("probGreen"),
      violet: formData.get("probViolet"),
    },
    multipliers: {
      red: formData.get("multRed"),
      green: formData.get("multGreen"),
      violet: formData.get("multViolet"),
    },
    maintenanceMode: formData.get("maintenanceMode") === "on",
  });
  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid configuration",
    };
  }
  try {
    await updateGameSettings(parsed.data, admin._id, admin.email);
    revalidatePath("/admin/config");
    revalidatePath("/dashboard");
    revalidatePath("/game");
    return { ok: true, message: "Game configuration saved" };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}
