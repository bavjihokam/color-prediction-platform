"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { AppError, errorFromUnknown } from "@/lib/errors";
import {
  changeUserRole,
  createUserByAdmin,
  setForcedResult,
  toggleUserStatus,
  updateGameSettings,
  writeAdminLog,
} from "@/lib/services/admin-service";
import type { Color, UserRole } from "@/lib/db/types";
import { adjustUserCoins } from "@/lib/services/wallet-service";
import { adminCreateUserSchema, settingsSchema } from "@/lib/validation";
import type { ActionState } from "./auth";

export async function adjustCoinsAction(formData: FormData): Promise<ActionState> {
  try {
    const admin = await requireAdmin();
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
    const admin = await requireAdmin();
    const result = await toggleUserStatus(userId, admin._id, admin.email);
    revalidatePath("/admin/users");
    revalidatePath("/admin");
    return { ok: true, message: result.isActive ? "User activated" : "User suspended" };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function adminCreateUserAction(formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const parsed = adminCreateUserSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    phone: formData.get("phone") ?? "",
    role: formData.get("role"),
    coins: formData.get("coins"),
  });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Invalid details" };
  }
  try {
    const user = await createUserByAdmin(parsed.data, admin._id, admin.email);
    revalidatePath("/admin/users");
    revalidatePath("/admin/transactions");
    revalidatePath("/admin");
    return { ok: true, message: `${user.role === "admin" ? "Admin" : "Player"} account created: ${user.email}` };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function adminChangeRoleAction(
  userId: string,
  role: UserRole,
): Promise<ActionState> {
  try {
    const admin = await requireAdmin();
    if (role !== "user" && role !== "admin") throw new AppError("Invalid role", "INVALID_INPUT");
    const user = await changeUserRole(userId, role, admin._id, admin.email);
    revalidatePath("/admin/users");
    revalidatePath("/admin");
    return { ok: true, message: `${user.email} is now ${role.toUpperCase()}` };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function adminSetResultAction(
  roundId: string,
  color: Color | null,
): Promise<ActionState> {
  try {
    const admin = await requireAdmin();
    if (color !== null && !["red", "green", "violet"].includes(color)) {
      throw new AppError("Invalid colour", "INVALID_INPUT");
    }
    const round = await setForcedResult(roundId, color, admin._id, admin.email);
    revalidatePath("/admin");
    revalidatePath("/admin/rounds");
    return {
      ok: true,
      message:
        color === null
          ? `Round #${round.roundNo} restored to random draw`
          : `Round #${round.roundNo} winning colour set to ${color.toUpperCase()}`,
    };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function updateSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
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
