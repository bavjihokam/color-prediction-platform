import QRCode from "qrcode";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { emitUser } from "@/lib/realtime";
import { newId, randomToken } from "@/lib/security";
import type { CoinOrder, CoinOrderStatus, Transaction } from "@/lib/db/types";
import { COIN_PACKS, type CoinPackId } from "@/lib/constants";

export { COIN_PACKS };
export type { CoinPackId };

/**
 * DEMO-ONLY coin top-up. The QR code contains a reference string, NOT a real
 * UPI/payment address. No money moves anywhere; confirming simply credits
 * virtual coins in test mode.
 */
export async function createDemoOrder(userId: string, packId: string) {
  const pack = COIN_PACKS.find((item) => item.id === packId);
  if (!pack) throw new AppError("Unknown coin pack", "INVALID_PACK", 400);

  const db = await getDb();
  const user = await db.collections.users.findOne({ _id: userId });
  if (!user || !user.isActive) throw new AppError("Account not found or suspended", "FORBIDDEN", 403);

  const now = Date.now();
  const order: CoinOrder = {
    _id: newId(),
    createdAt: now,
    userId,
    userEmail: user.email,
    userName: user.name,
    packId: pack.id,
    coins: pack.coins,
    demoPrice: pack.demoPrice,
    status: "pending",
    qrToken: randomToken(16),
  };
  await db.collections.coinOrders.insertOne(order);

  const payload = [
    "COLORPLAY-DEMO",
    `ORDER:${order._id}`,
    `USER:${userId}`,
    `COINS:${pack.coins}`,
    "NO-REAL-MONEY",
  ].join("|");
  const qrDataUrl = await QRCode.toDataURL(payload, {
    width: 320,
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#07090f", light: "#ffffff" },
  });

  return { order, qrDataUrl, payload };
}

export async function confirmDemoOrder(userId: string, orderId: string) {
  const db = await getDb();

  const outcome = await db.exclusive(async (collections) => {
    const order = await collections.coinOrders.findOne({ _id: orderId });
    if (!order || order.userId !== userId) throw new AppError("Order not found", "NOT_FOUND", 404);
    if (order.status !== "pending") {
      throw new AppError("This demo order is already completed", "ORDER_CLOSED", 409);
    }
    const user = await collections.users.findOne({ _id: userId });
    if (!user || !user.isActive) throw new AppError("Account not found or suspended", "FORBIDDEN", 403);

    const balance = user.coins + order.coins;
    await collections.users.updateOne({ _id: userId }, { $inc: { coins: order.coins } });
    await collections.coinOrders.updateOne(
      { _id: orderId, status: "pending" },
      { $set: { status: "paid", paidAt: Date.now() } },
    );
    await collections.transactions.insertOne({
      _id: newId(),
      createdAt: Date.now(),
      userId,
      userEmail: user.email,
      type: "demo_purchase",
      amount: order.coins,
      balanceAfter: balance,
      description: `Demo QR top-up — ${order.packId} pack`,
    } as Transaction);
    return { coins: order.coins, balance };
  });

  emitUser(userId, "wallet:updated", { balance: outcome.balance });
  return outcome;
}

export async function listUserOrders(userId: string, limit = 30): Promise<CoinOrder[]> {
  const db = await getDb();
  return db.collections.coinOrders.find(
    { userId },
    { sort: { createdAt: -1 }, limit: Math.min(limit, 100) },
  );
}

export async function listAllOrders(
  options: { limit?: number; status?: CoinOrderStatus } = {},
): Promise<CoinOrder[]> {
  const db = await getDb();
  const filter: Record<string, unknown> = {};
  if (options.status) filter.status = options.status;
  return db.collections.coinOrders.find(filter as any, {
    sort: { createdAt: -1 },
    limit: Math.min(options.limit ?? 100, 300),
  });
}

export async function getOrderStats() {
  const db = await getDb();
  const orders = await db.collections.coinOrders.find({}, { limit: 2000 });
  return {
    total: orders.length,
    paid: orders.filter((order) => order.status === "paid").length,
    pending: orders.filter((order) => order.status === "pending").length,
    coinsIssued: orders
      .filter((order) => order.status === "paid")
      .reduce((sum, order) => sum + order.coins, 0),
  };
}
