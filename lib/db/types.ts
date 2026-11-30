/**
 * Shared domain types for the Color Prediction Platform.
 * All monetary values are VIRTUAL COINS — this app never handles real money.
 */

export type Color = "red" | "green" | "violet";
export const COLORS: Color[] = ["red", "green", "violet"];

export type UserRole = "user" | "admin";
export type RoundStatus = "betting" | "settling" | "settled";
export type PredictionStatus = "pending" | "won" | "lost";
export type TransactionType =
  | "welcome_bonus"
  | "daily_bonus"
  | "prediction_debit"
  | "prediction_win"
  | "admin_adjustment"
  | "demo_purchase"
  | "refund";

export interface BaseDoc {
  _id: string;
  createdAt: number;
}

export interface User extends BaseDoc {
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  coins: number;
  totalWagered: number;
  totalWon: number;
  wins: number;
  losses: number;
  isActive: boolean;
  lastLoginAt?: number;
  lastDailyBonusAt?: number;
  avatar: string;
  referralCode: string;
}

export interface GameRound extends BaseDoc {
  roundNo: number;
  startTime: number;
  endTime: number;
  status: RoundStatus;
  result: Color | null;
  totalPool: number;
  predictionCount: number;
  winnerCount: number;
  settledAt?: number;
  /** Admin override of the draw, applied at settlement. Never sent to players early. */
  forcedResult?: Color | null;
  forcedBy?: string;
  forcedAt?: number;
}

export interface Prediction extends BaseDoc {
  userId: string;
  userEmail: string;
  userName: string;
  roundId: string;
  roundNo: number;
  color: Color;
  amount: number;
  multiplier: number;
  potentialWin: number;
  status: PredictionStatus;
  payout: number;
  settledAt?: number;
}

export interface Transaction extends BaseDoc {
  userId: string;
  userEmail?: string;
  type: TransactionType;
  amount: number;
  balanceAfter: number;
  description: string;
  roundId?: string;
  predictionId?: string;
  adminId?: string;
}

export interface AdminLog extends BaseDoc {
  adminId: string;
  adminEmail: string;
  action: string;
  targetType?: string;
  targetId?: string;
  details?: string;
  ip?: string;
}

export interface Settings extends BaseDoc {
  roundDurationSec: number;
  minBet: number;
  maxBet: number;
  welcomeBonus: number;
  dailyBonus: number;
  probabilities: Record<Color, number>;
  multipliers: Record<Color, number>;
  maintenanceMode: boolean;
  updatedAt: number;
  updatedBy?: string;
}

export type CoinOrderStatus = "pending" | "paid" | "rejected";

export type PaymentStatus = "created" | "paid" | "failed" | "refunded";
export type PaymentGateway = "sandbox";
export type CoinRequestStatus = "pending" | "approved" | "rejected";

export interface CoinOrder extends BaseDoc {
  userId: string;
  userEmail: string;
  userName: string;
  packId: string;
  coins: number;
  demoPrice: number;
  status: CoinOrderStatus;
  qrToken: string;
  paidAt?: number;
}

export interface RoundBetSummary {
  red: { count: number; amount: number };
  green: { count: number; amount: number };
  violet: { count: number; amount: number };
}

export interface PaymentWallet extends BaseDoc {
  userId: string;
  /** Cumulative verified sandbox payments, never a withdrawable/stored-value balance. */
  totalPaidInr: number;
  currency: "INR";
  updatedAt: number;
}

export interface PaymentOrder extends BaseDoc {
  userId: string;
  userEmail: string;
  userName: string;
  productId: string;
  product: string;
  amount: number;
  currency: "INR";
  gateway: PaymentGateway;
  gatewayOrderId: string;
  status: PaymentStatus;
  signature?: string;
  paidAt?: number;
  webhookReceivedAt?: number;
  failureReason?: string;
}

export interface PaymentTransaction extends BaseDoc {
  userId: string;
  userEmail?: string;
  type: "order_created" | "payment_captured" | "payment_failed" | "refund";
  amount: number;
  currency: "INR";
  orderId: string;
  paymentId?: string;
  status: PaymentStatus;
  gateway: PaymentGateway;
  description: string;
  balanceAfter?: number;
}

export interface Subscription extends BaseDoc {
  userId: string;
  product: string;
  status: "active" | "expired" | "cancelled";
  startedAt: number;
  expiresAt: number;
  orderId: string;
}

export interface CoinRequest extends BaseDoc {
  userId: string;
  userEmail: string;
  userName: string;
  amount: number;
  reason: string;
  status: CoinRequestStatus;
  resolvedAt?: number;
  resolvedBy?: string;
  adminNote?: string;
}

export interface DatabaseCollections {
  users: Collection<User>;
  gameRounds: Collection<GameRound>;
  predictions: Collection<Prediction>;
  transactions: Collection<Transaction>;
  adminLogs: Collection<AdminLog>;
  coinOrders: Collection<CoinOrder>;
  coinRequests: Collection<CoinRequest>;
  paymentWallets: Collection<PaymentWallet>;
  paymentOrders: Collection<PaymentOrder>;
  paymentTransactions: Collection<PaymentTransaction>;
  subscriptions: Collection<Subscription>;
  settings: Collection<Settings>;
}

/** Mongo-like filter. Kept deliberately permissive so both backends share it. */
export type Filter<T> = Record<string, any> & Partial<Record<keyof T, any>>;

export interface QueryOptions<T> {
  sort?: Partial<Record<keyof T, 1 | -1>>;
  limit?: number;
  skip?: number;
}

export interface UpdateSpec<T> {
  $set?: Partial<T> & Record<string, any>;
  $inc?: Partial<Record<keyof T, number>> & Record<string, number>;
}

export interface UpdateResult {
  matchedCount: number;
  modifiedCount: number;
}

export interface Collection<T extends BaseDoc> {
  findOne(filter: Filter<T>, options?: QueryOptions<T>): Promise<T | null>;
  find(filter: Filter<T>, options?: QueryOptions<T>): Promise<T[]>;
  insertOne(doc: T): Promise<T>;
  updateOne(filter: Filter<T>, update: UpdateSpec<T>): Promise<UpdateResult>;
  updateMany(filter: Filter<T>, update: UpdateSpec<T>): Promise<UpdateResult>;
  deleteOne(filter: Filter<T>): Promise<{ deletedCount: number }>;
  countDocuments(filter: Filter<T>): Promise<number>;
  findOneAndUpdate(
    filter: Filter<T>,
    update: UpdateSpec<T>,
    options?: { returnDocument?: "before" | "after" },
  ): Promise<T | null>;
  createIndex(keys: Record<string, 1 | -1>, options?: { unique?: boolean }): Promise<string>;
}

/** Public, safe representation of a user (never contains the password hash). */
export type PublicUser = Omit<User, "passwordHash">;

export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _passwordHash, ...safe } = user;
  return safe;
}
