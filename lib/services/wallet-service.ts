import { getDb } from "@/lib/db";
import { newId } from "@/lib/security";
import { AppError } from "@/lib/errors";
import type { Transaction, TransactionType } from "@/lib/db/types";
import { emitUser } from "@/lib/realtime";

export async function getUserTransactions(
  userId: string,
  options: { limit?: number; skip?: number; type?: TransactionType } = {},
): Promise<Transaction[]> {
  const db = await getDb();
  const filter: Record<string, unknown> = { userId };
  if (options.type) filter.type = options.type;
  return db.collections.transactions.find(filter as any, {
    sort: { createdAt: -1 },
    limit: Math.min(options.limit ?? 50, 200),
    skip: options.skip ?? 0,
  });
}

export async function getWalletSummary(userId: string) {
  const db = await getDb();
  const [user, transactions] = await Promise.all([
    db.collections.users.findOne({ _id: userId }),
    getUserTransactions(userId, { limit: 200 }),
  ]);
  if (!user) throw new AppError("Account not found", "NOT_FOUND", 404);

  const days: { label: string; won: number; wagered: number }[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const date = new Date();
    date.setUTCHours(0, 0, 0, 0);
    date.setUTCDate(date.getUTCDate() - i);
    const start = date.getTime();
    const end = start + 86_400_000;
    const dayTx = transactions.filter((tx) => tx.createdAt >= start && tx.createdAt < end);
    days.push({
      label: date.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
      won: dayTx.filter((tx) => tx.type === "prediction_win").reduce((s, tx) => s + tx.amount, 0),
      wagered: dayTx.filter((tx) => tx.type === "prediction_debit").reduce((s, tx) => s + -tx.amount, 0),
    });
  }

  return {
    coins: user.coins,
    totalWagered: user.totalWagered,
    totalWon: user.totalWon,
    wins: user.wins,
    losses: user.losses,
    series: days,
    transactions,
  };
}

export async function adjustUserCoins(
  userId: string,
  amount: number,
  description: string,
  adminId: string,
): Promise<{ balance: number }> {
  if (!Number.isFinite(amount) || amount === 0) {
    throw new AppError("Enter a non-zero amount", "INVALID_AMOUNT");
  }
  if (!Number.isInteger(amount)) {
    throw new AppError("Amount must be a whole number of coins", "INVALID_AMOUNT");
  }
  const db = await getDb();

  return db.exclusive(async (collections) => {
    const user = await collections.users.findOne({ _id: userId });
    if (!user) throw new AppError("User not found", "NOT_FOUND", 404);
    const balance = user.coins + amount;
    if (balance < 0) throw new AppError("Cannot deduct more coins than the user owns", "INSUFFICIENT_FUNDS");

    await collections.users.updateOne({ _id: user._id }, { $inc: { coins: amount } });
    await collections.transactions.insertOne({
      _id: newId(),
      createdAt: Date.now(),
      userId: user._id,
      userEmail: user.email,
      type: "admin_adjustment",
      amount,
      balanceAfter: balance,
      description: description.trim() || (amount > 0 ? "Admin coin credit" : "Admin coin debit"),
      adminId,
    } as Transaction);
    return { balance };
  }).then((result) => {
    emitUser(userId, "wallet:updated", { balance: result.balance });
    return result;
  });
}

export async function getAllTransactions(
  options: { limit?: number; skip?: number; search?: string } = {},
): Promise<Transaction[]> {
  const db = await getDb();
  const limit = Math.min(options.limit ?? 100, 300);
  if (!options.search?.trim()) {
    return db.collections.transactions.find({}, { sort: { createdAt: -1 }, limit, skip: options.skip ?? 0 });
  }
  const search = options.search.trim().toLowerCase();
  const all = await db.collections.transactions.find({}, { sort: { createdAt: -1 }, limit: 3000 });
  return all
    .filter(
      (tx) =>
        tx.userEmail?.toLowerCase().includes(search) ||
        tx.description.toLowerCase().includes(search) ||
        tx.type.includes(search),
    )
    .slice(options.skip ?? 0, (options.skip ?? 0) + limit);
}
