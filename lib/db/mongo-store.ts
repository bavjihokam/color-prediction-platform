import { AsyncLocalStorage } from "node:async_hooks";
import { MongoClient, type ClientSession, type Collection as NativeCollection, type Db, type Sort } from "mongodb";
import type {
  BaseDoc,
  Collection,
  DatabaseCollections,
  Filter,
  QueryOptions,
  UpdateSpec,
} from "./types";

/** Native MongoClient adapter. Works with MongoDB Atlas (mongodb+srv://). */

const sessionStore = new AsyncLocalStorage<{ session: ClientSession }>();

function adapt<T extends BaseDoc>(collection: NativeCollection<T>): Collection<T> {
  const sessionOptions = <O extends Record<string, unknown>>(options: O): O & { session?: ClientSession } => {
    const session = sessionStore.getStore()?.session;
    return session ? { ...options, session } : options;
  };

  return {
    async findOne(filter, options?: QueryOptions<T>) {
      return collection.findOne(filter as Filter<T>, {
        ...sessionOptions({}),
        ...(options?.sort ? { sort: options.sort as Sort } : {}),
      }) as Promise<T | null>;
    },
    async find(filter, options?: QueryOptions<T>) {
      let cursor = collection.find(filter as Filter<T>, sessionOptions({}));
      if (options?.sort) cursor = cursor.sort(options.sort as Sort);
      if (typeof options?.skip === "number") cursor = cursor.skip(options.skip);
      if (typeof options?.limit === "number") cursor = cursor.limit(options.limit);
      return cursor.toArray() as Promise<T[]>;
    },
    async insertOne(doc) {
      await collection.insertOne(doc as any, sessionOptions({}));
      return doc;
    },
    async updateOne(filter, update) {
      const result = await collection.updateOne(filter as Filter<T>, update as any, sessionOptions({}));
      return { matchedCount: result.matchedCount, modifiedCount: result.modifiedCount };
    },
    async updateMany(filter, update) {
      const result = await collection.updateMany(filter as Filter<T>, update as any, sessionOptions({}));
      return { matchedCount: result.matchedCount, modifiedCount: result.modifiedCount };
    },
    async deleteOne(filter) {
      const result = await collection.deleteOne(filter as Filter<T>, sessionOptions({}));
      return { deletedCount: result.deletedCount };
    },
    async countDocuments(filter) {
      return collection.countDocuments(filter as Filter<T>, sessionOptions({}));
    },
    async findOneAndUpdate(filter, update, options) {
      const result = await collection.findOneAndUpdate(filter as Filter<T>, update as any, {
        ...sessionOptions({}),
        returnDocument: options?.returnDocument === "before" ? "before" : "after",
      });
      return result as T | null;
    },
    async createIndex(keys, options) {
      return collection.createIndex(keys, { ...sessionOptions({}), ...options });
    },
  };
}

export async function createMongoDatabase(uri: string, dbName: string) {
  const client = new MongoClient(uri, {
    maxPoolSize: 20,
    minPoolSize: 1,
    serverSelectionTimeoutMS: 15_000,
  });
  await client.connect();
  const db: Db = client.db(dbName);

  const collections: DatabaseCollections = {
    users: adapt<any>(db.collection("users")),
    gameRounds: adapt<any>(db.collection("gameRounds")),
    predictions: adapt<any>(db.collection("predictions")),
    transactions: adapt<any>(db.collection("transactions")),
    adminLogs: adapt<any>(db.collection("adminLogs")),
    coinOrders: adapt<any>(db.collection("coinOrders")),
    coinRequests: adapt<any>(db.collection("coinRequests")),
    paymentWallets: adapt<any>(db.collection("paymentWallets")),
    paymentOrders: adapt<any>(db.collection("paymentOrders")),
    paymentTransactions: adapt<any>(db.collection("paymentTransactions")),
    subscriptions: adapt<any>(db.collection("subscriptions")),
    settings: adapt<any>(db.collection("settings")),
  };

  // Enforce integrity at the database level as well as in application code.
  await collections.users.createIndex({ email: 1 }, { unique: true });
  await collections.gameRounds.createIndex({ roundNo: 1 }, { unique: true });
  await collections.predictions.createIndex({ userId: 1, roundId: 1 }, { unique: true });
  await collections.predictions.createIndex({ roundId: 1 });
  await collections.transactions.createIndex({ userId: 1, createdAt: -1 });
  await collections.adminLogs.createIndex({ createdAt: -1 });
  await collections.coinOrders.createIndex({ userId: 1, createdAt: -1 });
  await collections.paymentOrders.createIndex({ gatewayOrderId: 1 }, { unique: true });
  await collections.paymentOrders.createIndex({ userId: 1, createdAt: -1 });
  await collections.paymentTransactions.createIndex({ orderId: 1 });

  return {
    backend: "mongodb" as const,
    collections,
    async exclusive<T>(fn: (collections: DatabaseCollections) => Promise<T>): Promise<T> {
      const session = client.startSession();
      try {
        return await session.withTransaction(() => sessionStore.run({ session }, () => fn(collections)));
      } catch (error) {
        // Standalone mongod does not support multi-document transactions.
        const message = error instanceof Error ? error.message : String(error);
        if (/Transaction numbers are only allowed|transactions are not supported/i.test(message)) {
          return fn(collections);
        }
        throw error;
      } finally {
        await session.endSession();
      }
    },
    async close() {
      await client.close();
    },
  };
}
