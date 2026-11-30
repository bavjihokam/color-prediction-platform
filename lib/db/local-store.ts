import { AsyncLocalStorage } from "node:async_hooks";
import { promises as fs } from "node:fs";
import path from "node:path";
import type {
  BaseDoc,
  Collection,
  DatabaseCollections,
  Filter,
  QueryOptions,
  UpdateSpec,
  UpdateResult,
} from "./types";

/**
 * Persistent local file store.
 *
 * Used automatically when MONGODB_URI is not set, so the complete platform is
 * runnable and testable without an external database. It implements the same
 * small Mongo-like collection API as the native MongoClient adapter.
 */

type StoreShape = Record<keyof DatabaseCollections, BaseDoc[]>;

const COLLECTION_NAMES: (keyof DatabaseCollections)[] = [
  "users",
  "gameRounds",
  "predictions",
  "transactions",
  "adminLogs",
  "coinOrders",
  "coinRequests",
  "paymentWallets",
  "paymentOrders",
  "paymentTransactions",
  "subscriptions",
  "settings",
];

const txContext = new AsyncLocalStorage<{ inTx: boolean }>();

function compareValues(a: unknown, b: unknown): number {
  if (a === b) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (typeof a === "number" && typeof b === "number") return a - b;
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

function matchField(actual: unknown, expected: unknown): boolean {
  if (expected !== null && typeof expected === "object" && !Array.isArray(expected)) {
    const ops = expected as Record<string, unknown>;
    for (const [op, value] of Object.entries(ops)) {
      switch (op) {
        case "$eq":
          if (compareValues(actual, value) !== 0) return false;
          break;
        case "$ne":
          if (compareValues(actual, value) === 0) return false;
          break;
        case "$gt":
          if (!(compareValues(actual, value) > 0)) return false;
          break;
        case "$gte":
          if (!(compareValues(actual, value) >= 0)) return false;
          break;
        case "$lt":
          if (!(compareValues(actual, value) < 0)) return false;
          break;
        case "$lte":
          if (!(compareValues(actual, value) <= 0)) return false;
          break;
        case "$in":
          if (!Array.isArray(value) || !value.some((v) => compareValues(actual, v) === 0)) return false;
          break;
        case "$nin":
          if (Array.isArray(value) && value.some((v) => compareValues(actual, v) === 0)) return false;
          break;
        case "$exists":
          if (Boolean(value) !== (actual !== undefined)) return false;
          break;
        case "$regex": {
          const flags = typeof ops.$options === "string" ? ops.$options : "i";
          if (!new RegExp(String(value), flags).test(String(actual ?? ""))) return false;
          break;
        }
        default:
          return false;
      }
    }
    return true;
  }
  return compareValues(actual, expected) === 0;
}

function matches<T extends BaseDoc>(doc: T, filter: Filter<T>): boolean {
  if (!filter) return true;
  for (const [key, expected] of Object.entries(filter)) {
    if (key === "$or") {
      const clauses = expected as Array<Record<string, unknown>>;
      if (!Array.isArray(clauses) || !clauses.some((clause) => matches(doc, clause as Filter<T>))) return false;
      continue;
    }
    if (key === "$and") {
      const clauses = expected as Array<Record<string, unknown>>;
      if (!Array.isArray(clauses) || !clauses.every((clause) => matches(doc, clause as Filter<T>))) return false;
      continue;
    }
    if (key === "$nor") {
      const clauses = expected as Array<Record<string, unknown>>;
      if (Array.isArray(clauses) && clauses.some((clause) => matches(doc, clause as Filter<T>))) return false;
      continue;
    }
    const value = key.includes(".") ? getNested(doc, key) : (doc as unknown as Record<string, unknown>)[key];
    if (!matchField(value, expected)) return false;
  }
  return true;
}

function getNested(obj: unknown, key: string): unknown {
  return key.split(".").reduce<unknown>((acc, part) => {
    if (acc && typeof acc === "object") return (acc as Record<string, unknown>)[part];
    return undefined;
  }, obj);
}

function setNested(obj: Record<string, any>, key: string, value: unknown): void {
  const parts = key.split(".");
  let cursor = obj;
  for (let i = 0; i < parts.length - 1; i += 1) {
    if (!cursor[parts[i]] || typeof cursor[parts[i]] !== "object") cursor[parts[i]] = {};
    cursor = cursor[parts[i]];
  }
  cursor[parts[parts.length - 1]] = value;
}

function applyUpdate<T extends BaseDoc>(doc: T, update: UpdateSpec<T>): T {
  const next = { ...doc } as Record<string, any>;
  if (update.$set) {
    for (const [key, value] of Object.entries(update.$set)) setNested(next, key, value);
  }
  if (update.$inc) {
    for (const [key, value] of Object.entries(update.$inc)) {
      const current = Number(getNested(next, key) ?? 0);
      setNested(next, key, current + Number(value ?? 0));
    }
  }
  return next as T;
}

export function createLocalDatabase(filePath: string) {
  const resolvedPath = path.resolve(filePath);
  let state: StoreShape = Object.fromEntries(
    COLLECTION_NAMES.map((name) => [name, []]),
  ) as unknown as StoreShape;
  let loaded = false;
  let writeQueue: Promise<unknown> = Promise.resolve();

  async function load(): Promise<void> {
    if (loaded) return;
    try {
      const raw = await fs.readFile(resolvedPath, "utf8");
      const parsed = JSON.parse(raw) as Partial<StoreShape>;
      for (const name of COLLECTION_NAMES) {
        if (Array.isArray(parsed[name])) state[name] = parsed[name] as BaseDoc[];
      }
    } catch {
      await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
      await persist();
    }
    loaded = true;
  }

  async function persist(): Promise<void> {
    const temp = `${resolvedPath}.${process.pid}.tmp`;
    await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
    await fs.writeFile(temp, JSON.stringify(state), "utf8");
    await fs.rename(temp, resolvedPath);
  }

  function enqueue<T>(fn: () => Promise<T>): Promise<T> {
    if (txContext.getStore()?.inTx) return fn();
    const run = writeQueue.then(fn, fn);
    writeQueue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  function rawCollection<T extends BaseDoc>(name: keyof DatabaseCollections): Collection<T> {
    const docs = () => state[name] as unknown as T[];
    return {
      async findOne(filter, options?: QueryOptions<T>) {
        await load();
        let found = docs().filter((doc) => matches(doc, filter));
        if (options?.sort && found.length > 1) {
          const sortEntries = Object.entries(options.sort) as [keyof T, 1 | -1][];
          found = [...found].sort((a, b) => {
            for (const [key, direction] of sortEntries) {
              const diff = compareValues(a[key], b[key]) * direction;
              if (diff !== 0) return diff;
            }
            return 0;
          });
        }
        return found[0] ?? null;
      },
      async find(filter, options?: QueryOptions<T>) {
        await load();
        let result = docs().filter((doc) => matches(doc, filter));
        if (options?.sort) {
          const sortEntries = Object.entries(options.sort) as [keyof T, 1 | -1][];
          result = [...result].sort((a, b) => {
            for (const [key, direction] of sortEntries) {
              const diff = compareValues(a[key], b[key]) * direction;
              if (diff !== 0) return diff;
            }
            return 0;
          });
        }
        const skip = options?.skip ?? 0;
        const limit = options?.limit ?? Number.MAX_SAFE_INTEGER;
        return result.slice(skip, skip + limit);
      },
      async insertOne(doc) {
        await load();
        docs().push(doc);
        await persist();
        return doc;
      },
      async updateOne(filter, update) {
        await load();
        const index = docs().findIndex((doc) => matches(doc, filter));
        if (index === -1) return { matchedCount: 0, modifiedCount: 0 };
        docs()[index] = applyUpdate(docs()[index], update);
        await persist();
        return { matchedCount: 1, modifiedCount: 1 };
      },
      async updateMany(filter, update) {
        await load();
        let matchedCount = 0;
        const list = docs();
        for (let i = 0; i < list.length; i += 1) {
          if (matches(list[i], filter)) {
            list[i] = applyUpdate(list[i], update);
            matchedCount += 1;
          }
        }
        if (matchedCount > 0) await persist();
        return { matchedCount, modifiedCount: matchedCount };
      },
      async deleteOne(filter) {
        await load();
        const index = docs().findIndex((doc) => matches(doc, filter));
        if (index === -1) return { deletedCount: 0 };
        docs().splice(index, 1);
        await persist();
        return { deletedCount: 1 };
      },
      async countDocuments(filter) {
        await load();
        return docs().filter((doc) => matches(doc, filter)).length;
      },
      async findOneAndUpdate(filter, update, options) {
        await load();
        const index = docs().findIndex((doc) => matches(doc, filter));
        if (index === -1) return null;
        const before = docs()[index];
        docs()[index] = applyUpdate(before, update);
        await persist();
        return options?.returnDocument === "before" ? before : docs()[index];
      },
      async createIndex() {
        return "local-index";
      },
    };
  }

  const raw = {
    users: rawCollection<any>("users"),
    gameRounds: rawCollection<any>("gameRounds"),
    predictions: rawCollection<any>("predictions"),
    transactions: rawCollection<any>("transactions"),
    adminLogs: rawCollection<any>("adminLogs"),
    coinOrders: rawCollection<any>("coinOrders"),
    coinRequests: rawCollection<any>("coinRequests"),
    paymentWallets: rawCollection<any>("paymentWallets"),
    paymentOrders: rawCollection<any>("paymentOrders"),
    paymentTransactions: rawCollection<any>("paymentTransactions"),
    subscriptions: rawCollection<any>("subscriptions"),
    settings: rawCollection<any>("settings"),
  } as DatabaseCollections;

  const locked: DatabaseCollections = {
    users: wrap(raw.users),
    gameRounds: wrap(raw.gameRounds),
    predictions: wrap(raw.predictions),
    transactions: wrap(raw.transactions),
    adminLogs: wrap(raw.adminLogs),
    coinOrders: wrap(raw.coinOrders),
    coinRequests: wrap(raw.coinRequests),
    paymentWallets: wrap(raw.paymentWallets),
    paymentOrders: wrap(raw.paymentOrders),
    paymentTransactions: wrap(raw.paymentTransactions),
    subscriptions: wrap(raw.subscriptions),
    settings: wrap(raw.settings),
  };

  function wrap<T extends BaseDoc>(collection: Collection<T>): Collection<T> {
    return {
      findOne: (filter, options) => enqueue(() => collection.findOne(filter, options)),
      find: (filter, options) => enqueue(() => collection.find(filter, options)),
      insertOne: (doc) => enqueue(() => collection.insertOne(doc)),
      updateOne: (filter, update) => enqueue(() => collection.updateOne(filter, update)),
      updateMany: (filter, update) => enqueue(() => collection.updateMany(filter, update)),
      deleteOne: (filter) => enqueue(() => collection.deleteOne(filter)),
      countDocuments: (filter) => enqueue(() => collection.countDocuments(filter)),
      findOneAndUpdate: (filter, update, options) =>
        enqueue(() => collection.findOneAndUpdate(filter, update, options)),
      createIndex: (keys, options) => enqueue(() => collection.createIndex(keys, options)),
    };
  }

  return {
    backend: "local" as const,
    collections: locked,
    async exclusive<T>(fn: (collections: DatabaseCollections) => Promise<T>): Promise<T> {
      return enqueue(async () => {
        try {
          return await txContext.run({ inTx: true }, () => fn(raw));
        } finally {
          await persist();
        }
      });
    },
    async close() {},
  };
}
