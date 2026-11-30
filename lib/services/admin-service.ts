import { getDb, getSettings } from "@/lib/db";
import { hashPassword, newId } from "@/lib/security";
import { AppError } from "@/lib/errors";
import { toPublicUser, type PublicUser } from "@/lib/db/types";
import { emitAdmin, emitGame } from "@/lib/realtime";
import type {
  AdminLog,
  Color,
  GameRound,
  Prediction,
  RoundBetSummary,
  Settings,
  Transaction,
  User,
  UserRole,
} from "@/lib/db/types";
import type { AdminCreateUserInput, SettingsInput } from "@/lib/validation";

export async function writeAdminLog(
  adminId: string,
  adminEmail: string,
  action: string,
  details?: string,
  targetType?: string,
  targetId?: string,
): Promise<void> {
  const db = await getDb();
  await db.collections.adminLogs.insertOne({
    _id: newId(),
    createdAt: Date.now(),
    adminId,
    adminEmail,
    action,
    details,
    targetType,
    targetId,
  } as AdminLog);
  emitAdmin("log", { action, details, at: Date.now() });
}

export async function getAdminAnalytics() {
  const db = await getDb();
  const [allUsers, allRounds, allPredictions, settings] = await Promise.all([
    db.collections.users.find({}, { limit: 5000 }),
    db.collections.gameRounds.find({}, { sort: { roundNo: -1 }, limit: 500 }),
    db.collections.predictions.find({}, { limit: 5000 }),
    getSettings(),
  ]);
  const players = allUsers.filter((u) => u.role === "user");
  const settled = allRounds.filter((r) => r.status === "settled");
  const totalPool = settled.reduce((sum, r) => sum + r.totalPool, 0);
  const totalPayout = allPredictions.reduce((sum, p) => sum + p.payout, 0);
  const todayStart = new Date().setUTCHours(0, 0, 0, 0);

  const distribution: Record<string, number> = { red: 0, green: 0, violet: 0 };
  for (const round of settled) if (round.result) distribution[round.result] += 1;

  const chart: { label: string; pool: number; payout: number; rounds: number }[] = [];
  for (let i = 13; i >= 0; i -= 1) {
    const day = new Date();
    day.setUTCHours(0, 0, 0, 0);
    day.setUTCDate(day.getUTCDate() - i);
    const start = day.getTime();
    const end = start + 86_400_000;
    const dayRounds = settled.filter((r) => r.settledAt && r.settledAt >= start && r.settledAt < end);
    chart.push({
      label: day.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
      pool: dayRounds.reduce((sum, r) => sum + r.totalPool, 0),
      payout: allPredictions
        .filter((p) => p.settledAt && p.settledAt >= start && p.settledAt < end)
        .reduce((sum, p) => sum + p.payout, 0),
      rounds: dayRounds.length,
    });
  }

  return {
    totalUsers: players.length,
    activeUsers: players.filter((u) => u.lastLoginAt && u.lastLoginAt >= todayStart).length,
    totalRounds: settled.length,
    totalPredictions: allPredictions.length,
    totalPool,
    totalPayout,
    netFlow: totalPool - totalPayout,
    coinsInCirculation: players.reduce((sum, u) => sum + u.coins, 0),
    distribution,
    chart,
    recentRounds: allRounds.slice(0, 10),
    recentUsers: [...players].sort((a, b) => b.createdAt - a.createdAt).slice(0, 6),
    settings,
  };
}

export async function listUsers(search = ""): Promise<User[]> {
  const db = await getDb();
  const users = await db.collections.users.find({}, { sort: { createdAt: -1 }, limit: 2000 });
  const query = search.trim().toLowerCase();
  return users.filter(
    (u) =>
      !query ||
      u.name.toLowerCase().includes(query) ||
      u.email.toLowerCase().includes(query) ||
      u.phone.includes(query),
  );
}

export async function getUserDetail(userId: string) {
  const db = await getDb();
  const [user, predictions, transactions] = await Promise.all([
    db.collections.users.findOne({ _id: userId }),
    db.collections.predictions.find({ userId }, { sort: { createdAt: -1 }, limit: 30 }),
    db.collections.transactions.find({ userId }, { sort: { createdAt: -1 }, limit: 30 }),
  ]);
  if (!user) throw new AppError("User not found", "NOT_FOUND", 404);
  return { user, predictions, transactions };
}

export async function toggleUserStatus(
  userId: string,
  adminId: string,
  adminEmail: string,
): Promise<{ isActive: boolean }> {
  const db = await getDb();
  const result = await db.exclusive(async (collections) => {
    const user = await collections.users.findOne({ _id: userId });
    if (!user) throw new AppError("User not found", "NOT_FOUND", 404);
    if (user.role === "admin") throw new AppError("Admin accounts cannot be suspended", "FORBIDDEN", 403);
    const isActive = !user.isActive;
    await collections.users.updateOne({ _id: userId }, { $set: { isActive } });
    return { isActive };
  });
  await writeAdminLog(
    adminId,
    adminEmail,
    result.isActive ? "activate_user" : "suspend_user",
    `${result.isActive ? "Activated" : "Suspended"} ${userId}`,
    "user",
    userId,
  );
  return result;
}

export async function updateGameSettings(
  input: SettingsInput,
  adminId: string,
  adminEmail: string,
): Promise<Settings> {
  const db = await getDb();
  const updated = await db.exclusive(async (collections) => {
    const current = await collections.settings.findOne({});
    if (!current) throw new AppError("Settings not found", "NOT_FOUND", 404);
    const next: Settings = {
      ...current,
      ...input,
      updatedAt: Date.now(),
      updatedBy: adminId,
    };
    await collections.settings.updateOne({ _id: current._id }, { $set: { ...input, updatedAt: next.updatedAt, updatedBy: adminId } });
    return next;
  });
  await writeAdminLog(adminId, adminEmail, "update_settings", "Game configuration updated", "settings", updated._id);
  emitGame("config:updated", {
    roundDurationSec: updated.roundDurationSec,
    maintenanceMode: updated.maintenanceMode,
  });
  emitAdmin("config:updated", updated);
  return updated;
}

export async function listAllRounds(limit = 100): Promise<GameRound[]> {
  const db = await getDb();
  return db.collections.gameRounds.find({}, { sort: { roundNo: -1 }, limit: Math.min(limit, 300) });
}

export async function listAllPredictions(limit = 100): Promise<Prediction[]> {
  const db = await getDb();
  return db.collections.predictions.find({}, { sort: { createdAt: -1 }, limit: Math.min(limit, 300) });
}

export async function getAdminLogs(limit = 100): Promise<AdminLog[]> {
  const db = await getDb();
  return db.collections.adminLogs.find({}, { sort: { createdAt: -1 }, limit: Math.min(limit, 300) });
}

/** Live bets for an open round, visible only in the admin panel. */
export async function getRoundBets(roundId: string): Promise<{
  predictions: Prediction[];
  summary: RoundBetSummary;
  total: number;
}> {
  const db = await getDb();
  const predictions = await db.collections.predictions.find(
    { roundId },
    { sort: { createdAt: 1 }, limit: 500 },
  );
  const summary: RoundBetSummary = {
    red: { count: 0, amount: 0 },
    green: { count: 0, amount: 0 },
    violet: { count: 0, amount: 0 },
  };
  for (const prediction of predictions) {
    summary[prediction.color].count += 1;
    summary[prediction.color].amount += prediction.amount;
  }
  return {
    predictions,
    summary,
    total: predictions.reduce((sum, prediction) => sum + prediction.amount, 0),
  };
}

/** Creates a player or admin account from the admin panel. */
export async function createUserByAdmin(
  input: AdminCreateUserInput,
  adminId: string,
  adminEmail: string,
): Promise<PublicUser> {
  const db = await getDb();
  const email = input.email.trim().toLowerCase();

  const user = await db.exclusive(async (collections) => {
    if (await collections.users.findOne({ email })) {
      throw new AppError("An account with this email already exists", "EMAIL_TAKEN", 409);
    }
    const now = Date.now();
    const created: User = {
      _id: newId(),
      createdAt: now,
      name: input.name.trim(),
      email,
      phone: input.phone ?? "",
      passwordHash: await hashPassword(input.password),
      role: input.role,
      coins: input.coins,
      totalWagered: 0,
      totalWon: 0,
      wins: 0,
      losses: 0,
      isActive: true,
      lastLoginAt: undefined,
      avatar: input.name.trim().slice(0, 1).toUpperCase(),
      referralCode: newId().slice(0, 8).toUpperCase(),
    };
    await collections.users.insertOne(created);
    if (input.coins > 0) {
      await collections.transactions.insertOne({
        _id: newId(),
        createdAt: now,
        userId: created._id,
        userEmail: created.email,
        type: "admin_adjustment",
        amount: input.coins,
        balanceAfter: input.coins,
        description: "Initial coins granted by administrator",
        adminId,
      } as Transaction);
    }
    return created;
  });

  await writeAdminLog(
    adminId,
    adminEmail,
    "create_user",
    `Created ${user.role} account ${user.email} with ${user.coins} coins`,
    "user",
    user._id,
  );
  return toPublicUser(user);
}

/** Changes a user's role. Guards against self-lockout and the last admin. */
export async function changeUserRole(
  userId: string,
  role: UserRole,
  adminId: string,
  adminEmail: string,
): Promise<PublicUser> {
  const db = await getDb();
  const user = await db.exclusive(async (collections) => {
    if (userId === adminId) {
      throw new AppError("You cannot change your own role", "SELF_CHANGE", 403);
    }
    const target = await collections.users.findOne({ _id: userId });
    if (!target) throw new AppError("User not found", "NOT_FOUND", 404);
    if (target.role === role) return toPublicUser(target);

    if (target.role === "admin" && role === "user") {
      const admins = await collections.users.find({ role: "admin", isActive: true });
      if (admins.length <= 1) {
        throw new AppError("At least one active administrator is required", "LAST_ADMIN", 409);
      }
    }
    await collections.users.updateOne({ _id: userId }, { $set: { role } });
    return toPublicUser({ ...target, role });
  });

  await writeAdminLog(
    adminId,
    adminEmail,
    "change_user_role",
    `${user.email}: ${user.role} role assigned`,
    "user",
    userId,
  );
  return user;
}

/**
 * Admin override for the winning colour of a round that has not settled yet.
 * The override is stored on the round and consumed at settlement time; players
 * never see it before the result is broadcast.
 */
export async function setForcedResult(
  roundId: string,
  color: Color | null,
  adminId: string,
  adminEmail: string,
): Promise<GameRound> {
  const db = await getDb();
  const now = Date.now();

  const round = await db.exclusive(async (collections) => {
    const current = await collections.gameRounds.findOne({ _id: roundId });
    if (!current) throw new AppError("Round not found", "NOT_FOUND", 404);
    if (current.status !== "betting" || current.endTime <= now) {
      throw new AppError("This round is already closed — result cannot be changed", "ROUND_CLOSED", 409);
    }
    await collections.gameRounds.updateOne(
      { _id: roundId, status: "betting" },
      { $set: { forcedResult: color, forcedBy: adminId, forcedAt: now } },
    );
    return {
      ...current,
      forcedResult: color,
      forcedBy: adminId,
      forcedAt: now,
    };
  });

  await writeAdminLog(
    adminId,
    adminEmail,
    "force_result",
    `Round #${round.roundNo} winning colour set to ${color ? color.toUpperCase() : "RANDOM"} before settlement`,
    "gameRound",
    roundId,
  );
  emitAdmin("result:override", { roundId, roundNo: round.roundNo, color });
  return round;
}
