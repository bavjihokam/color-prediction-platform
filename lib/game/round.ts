import { newId } from "@/lib/security";
import type { DatabaseCollections, GameRound, Settings } from "@/lib/db/types";

/** Creates the next betting round. Callers must be inside db.exclusive(). */
export async function createRound(
  collections: DatabaseCollections,
  settings: Settings,
  now = Date.now(),
): Promise<GameRound> {
  const last = await collections.gameRounds.find({}, { sort: { roundNo: -1 }, limit: 1 });
  const roundNo = (last[0]?.roundNo ?? 0) + 1;
  const round: GameRound = {
    _id: newId(),
    createdAt: now,
    roundNo,
    startTime: now,
    endTime: now + Math.max(10, settings.roundDurationSec) * 1000,
    status: "betting",
    result: null,
    totalPool: 0,
    predictionCount: 0,
    winnerCount: 0,
  };
  await collections.gameRounds.insertOne(round);
  return round;
}

/** Ensures there is always exactly one open betting round. */
export async function ensureActiveRound(
  collections: DatabaseCollections,
  settings: Settings,
  now = Date.now(),
): Promise<GameRound | null> {
  const active = await collections.gameRounds.findOne(
    { status: "betting", endTime: { $gt: now } },
    { sort: { roundNo: -1 } },
  );
  if (active) return active;

  const stuck = await collections.gameRounds.findOne(
    { status: "betting", endTime: { $lte: now } },
    { sort: { roundNo: -1 } },
  );
  if (stuck) return null; // The scheduler will settle it first.
  return createRound(collections, settings, now);
}
