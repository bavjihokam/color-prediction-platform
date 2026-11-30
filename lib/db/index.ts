import path from "node:path";
import { hashPassword, newId } from "@/lib/security";
import { ensureActiveRound } from "@/lib/game/round";
import { createLocalDatabase } from "./local-store";
import { createMongoDatabase } from "./mongo-store";
import type { DatabaseCollections, Settings, User } from "./types";

export interface Database {
  backend: "mongodb" | "local";
  collections: DatabaseCollections;
  exclusive<T>(fn: (collections: DatabaseCollections) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export const DEFAULT_SETTINGS: Omit<Settings, "_id" | "createdAt"> = {
  roundDurationSec: 60,
  minBet: 10,
  maxBet: 10000,
  welcomeBonus: 1000,
  dailyBonus: 100,
  probabilities: { red: 46, green: 46, violet: 8 },
  multipliers: { red: 2, green: 2, violet: 4.5 },
  maintenanceMode: false,
  updatedAt: Date.now(),
};

const globalForDb = globalThis as unknown as {
  __colorDb?: Promise<Database>;
};

async function initialize(): Promise<Database> {
  const uri = process.env.MONGODB_URI?.trim();
  const db = uri
    ? await createMongoDatabase(uri, process.env.MONGODB_DB?.trim() || "colorprediction")
    : createLocalDatabase(
        process.env.LOCAL_DB_FILE ||
          path.join(process.cwd(), ".data", "db.json"),
      );

  await seed(db);
  return db;
}

export function getDb(): Promise<Database> {
  if (!globalForDb.__colorDb) {
    globalForDb.__colorDb = initialize().catch((error) => {
      globalForDb.__colorDb = undefined;
      throw error;
    });
  }
  return globalForDb.__colorDb;
}

async function seed(db: Database): Promise<void> {
  await db.exclusive(async (collections) => {
    const settings = await collections.settings.findOne({});
    if (!settings) {
      await collections.settings.insertOne({
        _id: newId(),
        createdAt: Date.now(),
        ...DEFAULT_SETTINGS,
      });
    }

    const adminEmail = (process.env.ADMIN_EMAIL || "admin@colorplay.game").toLowerCase();
    const existingAdmin = await collections.users.findOne({ email: adminEmail });
    if (!existingAdmin) {
      const admin: User = {
        _id: newId(),
        createdAt: Date.now(),
        name: process.env.ADMIN_NAME || "Super Admin",
        email: adminEmail,
        phone: "",
        passwordHash: await hashPassword(process.env.ADMIN_PASSWORD || "Admin@12345"),
        role: "admin",
        coins: 0,
        totalWagered: 0,
        totalWon: 0,
        wins: 0,
        losses: 0,
        isActive: true,
        avatar: "A",
        referralCode: "ADMIN",
      };
      await collections.users.insertOne(admin);
    } else if (existingAdmin.role !== "admin") {
      await collections.users.updateOne(
        { _id: existingAdmin._id },
        { $set: { role: "admin", isActive: true } },
      );
    }

    const currentSettings = (await collections.settings.findOne({}))!;
    await ensureActiveRound(collections, currentSettings);
  });
}

export async function getSettings(): Promise<Settings> {
  const db = await getDb();
  const settings = await db.collections.settings.findOne({});
  return settings ?? { _id: "defaults", createdAt: Date.now(), ...DEFAULT_SETTINGS };
}

export { newId };
export type { DatabaseCollections };
