"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  SESSION_COOKIE,
  getCurrentUser,
  requireUser,
  sessionCookieOptions,
} from "@/lib/auth";
import { AppError, errorFromUnknown } from "@/lib/errors";
import {
  changePassword,
  claimDailyBonus,
  loginUser,
  registerUser,
  updateProfile,
} from "@/lib/services/auth-service";
import {
  loginSchema,
  passwordChangeSchema,
  profileSchema,
  registerSchema,
} from "@/lib/validation";

export interface ActionState {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string[]>;
}

function formToObject(formData: FormData): Record<string, unknown> {
  return Object.fromEntries(formData.entries());
}

function zodErrors(error: z.ZodError): Record<string, string[]> {
  return error.flatten().fieldErrors as Record<string, string[]>;
}

export async function registerAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = registerSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { ok: false, message: "Please check the highlighted fields", fieldErrors: zodErrors(parsed.error) };
  }
  try {
    const { token } = await registerUser(parsed.data);
    const store = await cookies();
    store.set(SESSION_COOKIE, token, sessionCookieOptions);
    revalidatePath("/");
    revalidatePath("/dashboard");
  } catch (error) {
    const { message } = errorFromUnknown(error);
    return { ok: false, message };
  }
  redirect("/dashboard");
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { ok: false, message: "Please check the highlighted fields", fieldErrors: zodErrors(parsed.error) };
  }
  try {
    const result = await loginUser(parsed.data);
    if (result.user.role !== "user") {
      throw new AppError("Please use the administrator login", "WRONG_PORTAL", 403);
    }
    const store = await cookies();
    store.set(SESSION_COOKIE, result.token, sessionCookieOptions);
    revalidatePath("/");
    revalidatePath("/dashboard");
  } catch (error) {
    const { message } = errorFromUnknown(error);
    return { ok: false, message };
  }
  redirect("/dashboard");
}

export async function adminLoginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { ok: false, message: "Please check the highlighted fields", fieldErrors: zodErrors(parsed.error) };
  }
  try {
    const result = await loginUser(parsed.data);
    if (result.user.role !== "admin") {
      throw new AppError("This account does not have administrator access", "FORBIDDEN", 403);
    }
    const store = await cookies();
    store.set(SESSION_COOKIE, result.token, sessionCookieOptions);
    revalidatePath("/admin");
  } catch (error) {
    const { message } = errorFromUnknown(error);
    return { ok: false, message };
  }
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  revalidatePath("/");
  redirect("/");
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = passwordChangeSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { ok: false, message: "Please check the highlighted fields", fieldErrors: zodErrors(parsed.error) };
  }
  try {
    await changePassword(user._id, parsed.data.currentPassword, parsed.data.newPassword);
    return { ok: true, message: "Password updated successfully" };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function updateProfileAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return { ok: false, message: "Please check the highlighted fields", fieldErrors: zodErrors(parsed.error) };
  }
  try {
    await updateProfile(user._id, parsed.data);
    revalidatePath("/profile");
    revalidatePath("/dashboard");
    return { ok: true, message: "Profile updated successfully" };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}

export async function claimDailyBonusAction(): Promise<{ ok: boolean; message: string; amount?: number }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "Please sign in first" };
  try {
    const result = await claimDailyBonus(user._id);
    revalidatePath("/dashboard");
    revalidatePath("/wallet");
    return { ok: true, message: `+${result.amount} bonus coins claimed!`, amount: result.amount };
  } catch (error) {
    return { ok: false, message: errorFromUnknown(error).message };
  }
}
