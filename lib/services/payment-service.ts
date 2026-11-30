import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { newId, randomToken } from "@/lib/security";
import { UPI_PRODUCT_PACKS, type UpiProductId } from "@/lib/constants/upi-products";

export { UPI_PRODUCT_PACKS, type UpiProductId };
import type {
  CoinRequest,
  CoinRequestStatus,
  PaymentOrder,
  PaymentStatus,
  PaymentTransaction,
  PaymentWallet,
  Subscription,
  Transaction,
} from "@/lib/db/types";

/**
 * OPTION A & B: STRICT WALLET SEPARATION + SANDBOX UPI GATEWAY SIMULATION
 *
 * Rules strictly enforced at backend & DB query level:
 * 1. Payment orders (UPI products/subscriptions ₹10, ₹50, ₹100, ₹500) operate
 *    EXCLUSIVELY on `paymentWallets`, `paymentOrders`, `subscriptions`, `paymentTransactions`.
 * 2. Successful UPI payments NEVER increment `users.coins` (Game Wallet).
 * 3. Game wagers & wins operate EXCLUSIVELY on `users.coins` (Game Wallet).
 * 4. Game winnings NEVER become withdrawable cash or transfer to Payment Wallet.
 * 5. Sandbox signatures use HMAC-SHA256 (`sandbox_secret_key`) to simulate true gateway
 *    verification and webhook idempotency.
 */

const SANDBOX_SECRET = process.env.SANDBOX_WEBHOOK_SECRET || "sandbox_upi_secret_key_demo_only";

export function calculateSandboxSignature(gatewayOrderId: string, amount: number, timestamp: number): string {
  return crypto
    .createHmac("sha256", SANDBOX_SECRET)
    .update(`${gatewayOrderId}:${amount}:${timestamp}`)
    .digest("hex");
}

export async function createPaymentOrder(userId: string, productId: UpiProductId) {
  const pack = UPI_PRODUCT_PACKS.find((p) => p.id === productId);
  if (!pack) throw new AppError("Invalid product selected", "INVALID_PRODUCT", 400);

  const db = await getDb();
  const user = await db.collections.users.findOne({ _id: userId });
  if (!user || !user.isActive) throw new AppError("Account not found or suspended", "FORBIDDEN", 403);

  const now = Date.now();
  const gatewayOrderId = `order_upisandbox_${randomToken(8)}`;
  const order: PaymentOrder = {
    _id: newId(),
    createdAt: now,
    userId: user._id,
    userEmail: user.email,
    userName: user.name,
    productId: pack.id,
    product: pack.name,
    amount: pack.amountInr,
    currency: "INR",
    gateway: "sandbox",
    gatewayOrderId,
    status: "created",
  };

  await db.exclusive(async (cols) => {
    await cols.paymentOrders.insertOne(order);
    await cols.paymentTransactions.insertOne({
      _id: newId(),
      createdAt: now,
      userId: user._id,
      userEmail: user.email,
      type: "order_created",
      amount: pack.amountInr,
      currency: "INR",
      orderId: order._id,
      status: "created",
      gateway: "sandbox",
      description: `Created UPI sandbox order for ${pack.name} (₹${pack.amountInr})`,
    } as PaymentTransaction);
  });

  const timestamp = Date.now();
  const signature = calculateSandboxSignature(gatewayOrderId, pack.amountInr, timestamp);

  return {
    order,
    sandboxCheckoutUrl: `/payment/sandbox-checkout?orderId=${order._id}`,
    payload: {
      gatewayOrderId,
      amount: pack.amountInr,
      currency: "INR",
      timestamp,
      signature,
      note: "SANDBOX SIMULATION ONLY — No money charged, separate from Game Wallet",
    },
  };
}

export async function verifyAndProcessSandboxPayment(
  orderId: string,
  providedSignature: string,
  timestamp: number,
  simulatedSuccess = true,
) {
  const db = await getDb();

  return db.exclusive(async (cols) => {
    const order = await cols.paymentOrders.findOne({ _id: orderId });
    if (!order) throw new AppError("Payment order not found", "NOT_FOUND", 404);

    if (order.status === "paid") {
      throw new AppError("This payment order was already captured", "ALREADY_PROCESSED", 409);
    }

    const expectedSig = calculateSandboxSignature(order.gatewayOrderId, order.amount, timestamp);
    if (providedSignature !== expectedSig) {
      await cols.paymentOrders.updateOne(
        { _id: orderId },
        { $set: { status: "failed", failureReason: "Invalid gateway HMAC signature" } },
      );
      await cols.paymentTransactions.insertOne({
        _id: newId(),
        createdAt: Date.now(),
        userId: order.userId,
        userEmail: order.userEmail,
        type: "payment_failed",
        amount: order.amount,
        currency: "INR",
        orderId: order._id,
        status: "failed",
        gateway: "sandbox",
        description: "Payment failed — invalid signature verification",
      } as PaymentTransaction);
      throw new AppError("Payment signature verification failed", "BAD_SIGNATURE", 400);
    }

    if (!simulatedSuccess) {
      await cols.paymentOrders.updateOne(
        { _id: orderId },
        { $set: { status: "failed", failureReason: "Simulated bank payment rejection" } },
      );
      await cols.paymentTransactions.insertOne({
        _id: newId(),
        createdAt: Date.now(),
        userId: order.userId,
        userEmail: order.userEmail,
        type: "payment_failed",
        amount: order.amount,
        currency: "INR",
        orderId: order._id,
        status: "failed",
        gateway: "sandbox",
        description: `Payment failed for ${order.product} — bank declined`,
      } as PaymentTransaction);
      return { ok: false, status: "failed", message: "Payment was declined by sandbox gateway" };
    }

    const now = Date.now();
    await cols.paymentOrders.updateOne(
      { _id: orderId, status: "created" },
      {
        $set: {
          status: "paid",
          paidAt: now,
          signature: providedSignature,
          webhookReceivedAt: now,
        },
      },
    );

    // Update PaymentWallet balance (₹ paid), STRICTLY keeping game coins untouched
    let pWallet = await cols.paymentWallets.findOne({ userId: order.userId });
    if (!pWallet) {
      pWallet = {
        _id: newId(),
        createdAt: now,
        userId: order.userId,
        totalPaidInr: 0,
        currency: "INR",
        updatedAt: now,
      };
      await cols.paymentWallets.insertOne(pWallet);
    }

    const nextPaidInr = (pWallet.totalPaidInr || 0) + order.amount;
    await cols.paymentWallets.updateOne(
      { userId: order.userId },
      { $set: { totalPaidInr: nextPaidInr, updatedAt: now } },
    );

    await cols.paymentTransactions.insertOne({
      _id: newId(),
      createdAt: now,
      userId: order.userId,
      userEmail: order.userEmail,
      type: "payment_captured",
      amount: order.amount,
      currency: "INR",
      orderId: order._id,
      paymentId: `pay_${randomToken(10)}`,
      status: "paid",
      gateway: "sandbox",
      description: `Captured UPI payment ₹${order.amount} for ${order.product}`,
      balanceAfter: nextPaidInr,
    } as PaymentTransaction);

    // If product is subscription, grant digital feature badge
    if (order.productId.startsWith("sub_")) {
      const days = order.productId === "sub_plus" ? 90 : 30;
      await cols.subscriptions.insertOne({
        _id: newId(),
        createdAt: now,
        userId: order.userId,
        product: order.product,
        status: "active",
        startedAt: now,
        expiresAt: now + days * 86_400_000,
        orderId: order._id,
      } as Subscription);
    }

    // STRICTNESS VERIFICATION: game wallet coins (users.coins) are guaranteed unchanged
    return {
      ok: true,
      status: "paid",
      message: `Payment of ₹${order.amount} verified and completed! Subscriptions/products updated.`,
      product: order.product,
      amountInr: order.amount,
    };
  });
}

/**
 * OPTION C: ADMIN APPROVAL FOR VIRTUAL COINS REQUEST
 */
export async function createCoinRequest(userId: string, amount: number, reason: string) {
  if (!Number.isInteger(amount) || amount <= 0 || amount > 50000) {
    throw new AppError("Request amount must be between 1 and 50,000 coins", "INVALID_AMOUNT", 400);
  }
  const db = await getDb();
  const user = await db.collections.users.findOne({ _id: userId });
  if (!user || !user.isActive) throw new AppError("Account not found or suspended", "FORBIDDEN", 403);

  const request: CoinRequest = {
    _id: newId(),
    createdAt: Date.now(),
    userId: user._id,
    userEmail: user.email,
    userName: user.name,
    amount,
    reason: reason.trim() || "Virtual coins requested for testing",
    status: "pending",
  };

  await db.collections.coinRequests.insertOne(request);
  return request;
}

export async function resolveCoinRequest(
  requestId: string,
  action: "approved" | "rejected",
  adminId: string,
  adminEmail: string,
  note?: string,
) {
  const db = await getDb();

  return db.exclusive(async (cols) => {
    const req = await cols.coinRequests.findOne({ _id: requestId });
    if (!req) throw new AppError("Coin request not found", "NOT_FOUND", 404);
    if (req.status !== "pending") {
      throw new AppError("This request has already been processed", "ALREADY_CLOSED", 409);
    }

    const now = Date.now();
    await cols.coinRequests.updateOne(
      { _id: requestId, status: "pending" },
      {
        $set: {
          status: action,
          resolvedAt: now,
          resolvedBy: adminEmail,
          adminNote: note?.trim() || undefined,
        },
      },
    );

    if (action === "approved") {
      const user = await cols.users.findOne({ _id: req.userId });
      if (!user) throw new AppError("User account no longer exists", "NOT_FOUND", 404);

      const newBalance = user.coins + req.amount;
      await cols.users.updateOne({ _id: req.userId }, { $inc: { coins: req.amount } });
      await cols.transactions.insertOne({
        _id: newId(),
        createdAt: now,
        userId: req.userId,
        userEmail: user.email,
        type: "admin_adjustment",
        amount: req.amount,
        balanceAfter: newBalance,
        description: `Admin approved coin request #${requestId.slice(-6)}: ${req.reason}`,
        adminId,
      } as Transaction);
    }

    return { requestId, action, amount: req.amount };
  });
}

export async function listUserCoinRequests(userId: string) {
  const db = await getDb();
  return db.collections.coinRequests.find({ userId }, { sort: { createdAt: -1 }, limit: 50 });
}

export async function listAllCoinRequests(status?: CoinRequestStatus) {
  const db = await getDb();
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  return db.collections.coinRequests.find(filter as any, { sort: { createdAt: -1 }, limit: 100 });
}

export async function listUserPaymentOrders(userId: string) {
  const db = await getDb();
  return db.collections.paymentOrders.find({ userId }, { sort: { createdAt: -1 }, limit: 50 });
}

export async function listUserSubscriptions(userId: string) {
  const db = await getDb();
  return db.collections.subscriptions.find({ userId }, { sort: { createdAt: -1 } });
}

export async function listAllPaymentOrders() {
  const db = await getDb();
  return db.collections.paymentOrders.find({}, { sort: { createdAt: -1 }, limit: 150 });
}

export async function listAllSubscriptions() {
  const db = await getDb();
  return db.collections.subscriptions.find({}, { sort: { createdAt: -1 }, limit: 150 });
}
