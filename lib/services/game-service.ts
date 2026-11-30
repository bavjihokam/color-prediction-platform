import { getDb, getSettings, type Database } from "@/lib/db";
import { ensureActiveRound } from "@/lib/game/round";
import { AppError } from "@/lib/errors";
import { emitAdmin, emitGame, emitUser } from "@/lib/realtime";
import { newId, secureRandomInt } from "@/lib/security";
import type {
  Color,
  DatabaseCollections,
  GameRound,
  Prediction,
  Settings,
  Transaction,
} from "@/lib/db/types";
import type { PredictionInput } from "@/lib/validation";

export interface SettlementResult {
  roundId: string;
  roundNo: number;
  result: Color;
  predictions: number;
  winners: number;
  pool: number;
  payout: number;
  winnerUserIds: string[];
  forced: boolean;
}

/** Strips admin-only override fields before a round reaches a player. */
function publicRound(round: GameRound): GameRound {
  const { forcedResult: _result, forcedBy: _by, forcedAt: _at, ...safe } = round;
  return safe;
}

/** Unbiased weighted draw using Node's cryptographic random generator. */
export function drawResult(settings: Settings): Color {
  const red = Math.max(0, settings.probabilities.red);
  const green = Math.max(0, settings.probabilities.green);
  const violet = Math.max(0, settings.probabilities.violet);
  const total = red + green + violet;
  if (total <= 0) return "red";
  const roll = secureRandomInt(total);
  if (roll < red) return "red";
  if (roll < red + green) return "green";
  return "violet";
}

export async function getActiveRound(): Promise<GameRound | null> {
  const db = await getDb();
  const settings = await getSettings();
  const round = await db.exclusive((collections) => ensureActiveRound(collections, settings));
  return round ? publicRound(round) : null;
}

export async function getRoundById(roundId: string): Promise<GameRound | null> {
  const db = await getDb();
  return db.collections.gameRounds.findOne({ _id: roundId });
}

export async function getRecentRounds(limit = 12): Promise<GameRound[]> {
  const db = await getDb();
  const rounds = await db.collections.gameRounds.find(
    { status: "settled" },
    { sort: { roundNo: -1 }, limit: Math.min(Math.max(limit, 1), 100) },
  );
  return rounds.map(publicRound);
}

export async function getLastResults(limit = 20): Promise<GameRound[]> {
  return getRecentRounds(limit);
}

export async function placePrediction(
  userId: string,
  input: PredictionInput,
): Promise<{ prediction: Prediction; balance: number }> {
  const db = await getDb();
  const settings = await getSettings();
  const now = Date.now();

  const outcome = await db.exclusive(async (collections) => {
    if (settings.maintenanceMode) {
      throw new AppError("Game is temporarily under maintenance", "MAINTENANCE", 503);
    }
    const user = await collections.users.findOne({ _id: userId });
    if (!user || !user.isActive) throw new AppError("Account not found or suspended", "FORBIDDEN", 403);

    const round = await collections.gameRounds.findOne({ _id: input.roundId });
    if (!round || round.status !== "betting" || round.endTime <= now) {
      throw new AppError("Betting is closed for this round", "ROUND_CLOSED", 409);
    }
    if (input.amount < settings.minBet || input.amount > settings.maxBet) {
      throw new AppError(
        `Bet amount must be between ${settings.minBet} and ${settings.maxBet} coins`,
        "INVALID_AMOUNT",
        400,
      );
    }
    if (await collections.predictions.findOne({ userId, roundId: round._id })) {
      throw new AppError("You have already predicted in this round", "DUPLICATE", 409);
    }
    if (user.coins < input.amount) {
      throw new AppError("Insufficient coin balance", "INSUFFICIENT_FUNDS", 400);
    }

    const multiplier = settings.multipliers[input.color];
    const prediction: Prediction = {
      _id: newId(),
      createdAt: now,
      userId,
      userEmail: user.email,
      userName: user.name,
      roundId: round._id,
      roundNo: round.roundNo,
      color: input.color,
      amount: input.amount,
      multiplier,
      potentialWin: Math.floor(input.amount * multiplier),
      status: "pending",
      payout: 0,
    };
    const balance = user.coins - input.amount;

    await collections.predictions.insertOne(prediction);
    await collections.users.updateOne(
      { _id: userId },
      { $inc: { coins: -input.amount, totalWagered: input.amount } },
    );
    await collections.transactions.insertOne({
      _id: newId(),
      createdAt: now,
      userId,
      userEmail: user.email,
      type: "prediction_debit",
      amount: -input.amount,
      balanceAfter: balance,
      description: `Prediction on round #${round.roundNo} — ${input.color}`,
      roundId: round._id,
      predictionId: prediction._id,
    } as Transaction);
    await collections.gameRounds.updateOne(
      { _id: round._id },
      { $inc: { totalPool: input.amount, predictionCount: 1 } },
    );

    return { prediction, balance };
  });

  emitUser(userId, "wallet:updated", { balance: outcome.balance });
  emitGame("round:updated", {
    roundId: input.roundId,
    totalPool: outcome.prediction.amount,
    predictionCount: 1,
    delta: true,
  });
  return outcome;
}

/**
 * Settles a single round. Safe to call more than once: each prediction is
 * claimed with a conditional atomic update before any coins are credited.
 */
async function settleRoundInternal(
  collections: DatabaseCollections,
  round: GameRound,
  settings: Settings,
  now: number,
): Promise<SettlementResult | null> {
  const claimed = await collections.gameRounds.findOneAndUpdate(
    { _id: round._id, status: { $in: ["betting", "settling"] }, endTime: { $lte: now } },
    { $set: { status: "settling" } },
    { returnDocument: "after" },
  );
  if (!claimed) return null;

  const forced = Boolean(round.forcedResult);
  const result = round.result ?? round.forcedResult ?? drawResult(settings);
  const predictions = await collections.predictions.find({ roundId: round._id });
  const multiplier = settings.multipliers[result];

  let winners = 0;
  let pool = 0;
  let payout = 0;
  const winnerUserIds: string[] = [];

  for (const prediction of predictions) {
    pool += prediction.amount;
    const won = prediction.color === result;
    const winAmount = won ? Math.floor(prediction.amount * multiplier) : 0;

    const pending = await collections.predictions.findOneAndUpdate(
      { _id: prediction._id, status: "pending" },
      { $set: { status: won ? "won" : "lost", payout: winAmount, settledAt: now } },
      { returnDocument: "before" },
    );
    if (!pending) continue; // Already settled by a previous run.

    if (won) {
      const updatedUser = await collections.users.findOneAndUpdate(
        { _id: prediction.userId },
        { $inc: { coins: winAmount, totalWon: winAmount, wins: 1 } },
        { returnDocument: "after" },
      );
      await collections.transactions.insertOne({
        _id: newId(),
        createdAt: now,
        userId: prediction.userId,
        userEmail: prediction.userEmail,
        type: "prediction_win",
        amount: winAmount,
        balanceAfter: updatedUser?.coins ?? 0,
        description: `Won round #${round.roundNo} — ${result}`,
        roundId: round._id,
        predictionId: prediction._id,
      } as Transaction);
      winners += 1;
      payout += winAmount;
      winnerUserIds.push(prediction.userId);
    } else {
      await collections.users.updateOne(
        { _id: prediction.userId },
        { $inc: { losses: 1 } },
      );
    }
  }

  await collections.gameRounds.updateOne(
    { _id: round._id },
    {
      $set: {
        status: "settled",
        result,
        settledAt: now,
        winnerCount: winners,
        totalPool: pool,
      },
    },
  );

  return {
    roundId: round._id,
    roundNo: round.roundNo,
    result,
    predictions: predictions.length,
    winners,
    pool,
    payout,
    winnerUserIds,
    forced,
  };
}

/** Only broadcast a new round when the id actually changes (avoid refresh storms). */
let lastBroadcastRoundId: string | null = null;

/** Called by the scheduler every second from server.mjs. */
export async function settleDueRounds(): Promise<{
  settled: SettlementResult[];
  active: GameRound | null;
}> {
  const db = await getDb();
  const settings = await getSettings();
  const now = Date.now();

  const output = await db.exclusive(async (collections) => {
    const due = await collections.gameRounds.find(
      { status: { $in: ["betting", "settling"] }, endTime: { $lte: now } },
      { sort: { roundNo: 1 }, limit: 10 },
    );
    const settled: SettlementResult[] = [];
    for (const round of due) {
      const result = await settleRoundInternal(collections, round, settings, now);
      if (result) settled.push(result);
    }
    const active = await ensureActiveRound(collections, settings, now);
    return { settled, active };
  });

  for (const result of output.settled) {
    emitGame("round:result", {
      roundId: result.roundId,
      roundNo: result.roundNo,
      result: result.result,
      winners: result.winners,
      totalPool: result.pool,
    });
    emitAdmin("game:settled", result);
    for (const userId of result.winnerUserIds) emitUser(userId, "round:won", result);
  }
  if (output.active && output.active._id !== lastBroadcastRoundId) {
    lastBroadcastRoundId = output.active._id;
    emitGame("round:new", publicRound(output.active));
  }

  return output;
}

export async function forceSettleRound(
  roundId: string,
  adminId: string,
): Promise<SettlementResult> {
  const db = await getDb();
  const settings = await getSettings();
  const now = Date.now();

  const result = await db.exclusive(async (collections) => {
    const round = await collections.gameRounds.findOne({ _id: roundId });
    if (!round) throw new AppError("Round not found", "NOT_FOUND", 404);
    if (round.status === "settled" && round.result) {
      throw new AppError("This round is already settled", "ALREADY_SETTLED", 409);
    }
    const settled = await collections.gameRounds.findOneAndUpdate(
      { _id: roundId, status: { $in: ["betting", "settling"] } },
      { $set: { endTime: now - 1, status: "settling" } },
      { returnDocument: "after" },
    );
    if (!settled) throw new AppError("Round cannot be settled", "CONFLICT", 409);
    const outcome = await settleRoundInternal(collections, { ...round, endTime: now - 1 }, settings, now);
    if (!outcome) throw new AppError("Round could not be settled", "CONFLICT", 409);
    await ensureActiveRound(collections, settings, now);
    return outcome;
  });

  emitGame("round:result", {
    roundId: result.roundId,
    roundNo: result.roundNo,
    result: result.result,
    winners: result.winners,
    totalPool: result.pool,
  });
  emitAdmin("log", { adminId, action: "force_settle_round", roundId });
  return result;
}

export async function createNextRoundNow(adminId: string): Promise<GameRound> {
  const db = await getDb();
  const settings = await getSettings();
  const round = await db.exclusive(async (collections) => {
    const open = await collections.gameRounds.findOne({ status: "betting", endTime: { $gt: Date.now() } });
    if (open) throw new AppError("There is already an open round", "CONFLICT", 409);
    const latest = await collections.gameRounds.find({}, { sort: { roundNo: -1 }, limit: 1 });
    const created = await collections.gameRounds.insertOne({
      _id: newId(),
      createdAt: Date.now(),
      roundNo: (latest[0]?.roundNo ?? 0) + 1,
      startTime: Date.now(),
      endTime: Date.now() + settings.roundDurationSec * 1000,
      status: "betting",
      result: null,
      totalPool: 0,
      predictionCount: 0,
      winnerCount: 0,
    } as GameRound);
    return created;
  });
  lastBroadcastRoundId = round._id;
  emitGame("round:new", publicRound(round));
  emitAdmin("log", { adminId, action: "create_round", roundId: round._id });
  return round;
}

export async function getUserPredictions(
  userId: string,
  options: { status?: string; limit?: number; skip?: number } = {},
): Promise<Prediction[]> {
  const db = await getDb();
  const filter: Record<string, unknown> = { userId };
  if (options.status === "won" || options.status === "lost" || options.status === "pending") {
    filter.status = options.status;
  }
  return db.collections.predictions.find(filter as any, {
    sort: { createdAt: -1 },
    limit: Math.min(options.limit ?? 50, 200),
    skip: options.skip ?? 0,
  });
}

export async function getPredictionById(id: string): Promise<Prediction | null> {
  const db = await getDb();
  return db.collections.predictions.findOne({ _id: id });
}

export async function getGameStats(): Promise<{
  totalRounds: number;
  totalPredictions: number;
  totalPool: number;
  totalPayout: number;
  distribution: Record<Color, number>;
}> {
  const db = await getDb();
  const [rounds, predictions] = await Promise.all([
    db.collections.gameRounds.find({ status: "settled" }, { limit: 1000 }),
    db.collections.predictions.find({}, { limit: 5000 }),
  ]);
  const distribution: Record<Color, number> = { red: 0, green: 0, violet: 0 };
  for (const round of rounds) if (round.result) distribution[round.result] += 1;
  return {
    totalRounds: rounds.length,
    totalPredictions: predictions.length,
    totalPool: rounds.reduce((sum, r) => sum + r.totalPool, 0),
    totalPayout: predictions.reduce((sum, p) => sum + p.payout, 0),
    distribution,
  };
}

export async function getLeaderboard(limit = 10) {
  const db = await getDb();
  const users = await db.collections.users.find(
    { role: "user", isActive: true },
    { sort: { totalWon: -1 }, limit: Math.min(limit, 50) },
  );
  return users.map((user, index) => ({
    rank: index + 1,
    id: user._id,
    name: user.name,
    avatar: user.avatar,
    totalWon: user.totalWon,
    wins: user.wins,
    coins: user.coins,
  }));
}

export async function getDashboardData(userId: string) {
  const db = await getDb();
  const [user, activeRound, recentRounds, predictions, settings] = await Promise.all([
    db.collections.users.findOne({ _id: userId }),
    getActiveRound(),
    getRecentRounds(15),
    getUserPredictions(userId, { limit: 8 }),
    getSettings(),
  ]);

  const winRate =
    user && user.wins + user.losses > 0
      ? Math.round((user.wins / (user.wins + user.losses)) * 100)
      : 0;

  return { user, activeRound, recentRounds, predictions, settings, winRate };
}
