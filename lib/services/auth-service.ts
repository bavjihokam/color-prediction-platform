import { getDb, getSettings } from "@/lib/db";
import { toPublicUser, type PublicUser, type Transaction, type User } from "@/lib/db/types";
import { AppError } from "@/lib/errors";
import {
  hashPassword,
  newId,
  randomToken,
  signSession,
  verifyPassword,
  type SessionPayload,
} from "@/lib/security";
import type { LoginInput, ProfileInput, RegisterInput } from "@/lib/validation";

export async function registerUser(input: RegisterInput): Promise<{ user: PublicUser; token: string }> {
  const db = await getDb();
  const settings = await getSettings();

  return db.exclusive(async (collections) => {
    const email = input.email.trim().toLowerCase();
    if (await collections.users.findOne({ email })) {
      throw new AppError("An account with this email already exists", "EMAIL_TAKEN", 409);
    }
    if (settings.maintenanceMode) {
      throw new AppError("Registration is temporarily disabled", "MAINTENANCE", 503);
    }

    const now = Date.now();
    const user: User = {
      _id: newId(),
      createdAt: now,
      name: input.name.trim(),
      email,
      phone: input.phone ?? "",
      passwordHash: await hashPassword(input.password),
      role: "user",
      coins: settings.welcomeBonus,
      totalWagered: 0,
      totalWon: 0,
      wins: 0,
      losses: 0,
      isActive: true,
      lastLoginAt: now,
      avatar: input.name.trim().slice(0, 1).toUpperCase(),
      referralCode: randomToken(4).slice(0, 8).toUpperCase(),
    };
    await collections.users.insertOne(user);

    if (settings.welcomeBonus > 0) {
      const tx: Transaction = {
        _id: newId(),
        createdAt: now,
        userId: user._id,
        userEmail: user.email,
        type: "welcome_bonus",
        amount: settings.welcomeBonus,
        balanceAfter: user.coins,
        description: "Welcome bonus — virtual coins",
      };
      await collections.transactions.insertOne(tx);
    }

    const token = await signSession({
      sub: user._id,
      email: user.email,
      role: user.role,
      name: user.name,
    });
    return { user: toPublicUser(user), token };
  });
}

export async function loginUser(input: LoginInput): Promise<{ user: PublicUser; token: string }> {
  const db = await getDb();
  const email = input.email.trim().toLowerCase();

  return db.exclusive(async (collections) => {
    const user = await collections.users.findOne({ email });
    if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
      throw new AppError("Invalid email or password", "INVALID_CREDENTIALS", 401);
    }
    if (!user.isActive) {
      throw new AppError("This account has been suspended. Contact support.", "SUSPENDED", 403);
    }

    const now = Date.now();
    await collections.users.updateOne({ _id: user._id }, { $set: { lastLoginAt: now } });

    const token = await signSession({
      sub: user._id,
      email: user.email,
      role: user.role,
      name: user.name,
    });
    return { user: toPublicUser({ ...user, lastLoginAt: now }), token };
  });
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const db = await getDb();
  await db.exclusive(async (collections) => {
    const user = await collections.users.findOne({ _id: userId });
    if (!user) throw new AppError("Account not found", "NOT_FOUND", 404);
    if (!(await verifyPassword(currentPassword, user.passwordHash))) {
      throw new AppError("Current password is incorrect", "INVALID_PASSWORD", 401);
    }
    await collections.users.updateOne(
      { _id: userId },
      { $set: { passwordHash: await hashPassword(newPassword) } },
    );
  });
}

export async function updateProfile(userId: string, input: ProfileInput): Promise<PublicUser> {
  const db = await getDb();
  return db.exclusive(async (collections) => {
    const user = await collections.users.findOne({ _id: userId });
    if (!user) throw new AppError("Account not found", "NOT_FOUND", 404);
    const updated = {
      ...user,
      name: input.name.trim(),
      phone: input.phone.trim(),
      avatar: input.name.trim().slice(0, 1).toUpperCase(),
    };
    await collections.users.updateOne(
      { _id: userId },
      { $set: { name: updated.name, phone: updated.phone, avatar: updated.avatar } },
    );
    return toPublicUser(updated);
  });
}

export async function claimDailyBonus(userId: string): Promise<{ amount: number; balance: number }> {
  const db = await getDb();
  const settings = await getSettings();

  return db.exclusive(async (collections) => {
    const user = await collections.users.findOne({ _id: userId });
    if (!user) throw new AppError("Account not found", "NOT_FOUND", 404);
    const now = Date.now();
    const last = user.lastDailyBonusAt ?? 0;
    const startOfToday = new Date(now).setUTCHours(0, 0, 0, 0);
    if (last >= startOfToday) {
      throw new AppError("You already claimed today's daily bonus", "ALREADY_CLAIMED", 409);
    }
    const balance = user.coins + settings.dailyBonus;
    await collections.users.updateOne(
      { _id: userId },
      { $inc: { coins: settings.dailyBonus }, $set: { lastDailyBonusAt: now } },
    );
    await collections.transactions.insertOne({
      _id: newId(),
      createdAt: now,
      userId,
      userEmail: user.email,
      type: "daily_bonus",
      amount: settings.dailyBonus,
      balanceAfter: balance,
      description: "Daily check-in bonus — virtual coins",
    });
    return { amount: settings.dailyBonus, balance };
  });
}

export async function getUserById(userId: string): Promise<PublicUser | null> {
  const db = await getDb();
  const user = await db.collections.users.findOne({ _id: userId });
  return user ? toPublicUser(user) : null;
}

export function sessionFromUser(
  user: Pick<User, "_id" | "email" | "role" | "name">,
): SessionPayload {
  return { sub: user._id, email: user.email, role: user.role, name: user.name };
}
