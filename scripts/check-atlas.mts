/**
 * Quick health check for the Atlas connection and the live app.
 * Run: pnpm check:atlas
 */
import nextEnv from "@next/env";
import { MongoClient } from "mongodb";

nextEnv.loadEnvConfig(process.cwd());

const uri = process.env.MONGODB_URI?.trim();
const dbName = process.env.MONGODB_DB?.trim() || "colorprediction";
const port = process.env.PORT || "3000";

if (!uri) {
  console.error("❌ MONGODB_URI set nahi hai (.env.local check karein)");
  process.exit(1);
}

console.log(`Atlas URI: ${uri.replace(/:([^:@/]+)@/, ":***@")}`);

const client = new MongoClient(uri, { serverSelectionTimeoutMS: 20_000 });
try {
  await client.connect();
  const db = client.db(dbName);
  const ping = await db.command({ ping: 1 });
  console.log(`\n✅ Atlas ping: ${ping.ok === 1 ? "OK" : "FAILED"}`);

  console.log("\n📊 Collections aur document count:");
  for (const name of [
    "users",
    "gameRounds",
    "predictions",
    "transactions",
    "adminLogs",
    "settings",
  ]) {
    console.log(`   ${name.padEnd(14)} = ${await db.collection(name).countDocuments()}`);
  }

  const rounds = await db
    .collection("gameRounds")
    .find({}, { sort: { roundNo: -1 }, limit: 3 })
    .toArray();
  console.log(
    "\n🕹️  Aakhri rounds:",
    rounds.map((r) => `#${r.roundNo} ${r.status}/${r.result ?? "-"}`).join(" | "),
  );

  const txs = await db
    .collection("transactions")
    .find({}, { sort: { createdAt: -1 }, limit: 3 })
    .toArray();
  console.log(
    "💸 Aakhri transactions:",
    txs.map((t) => `${t.type}:${t.amount}`).join(" | "),
  );

  console.log(`\n🌐 App health (port ${port}):`);
  try {
    const res = await fetch(`http://127.0.0.1:${port}/health`);
    console.log("  ", res.status, await res.text());
  } catch (error) {
    console.log("   ❌ App chal nahi raha:", (error as Error).message);
  }
} catch (error) {
  console.error("\n❌ Atlas connection failed:", (error as Error).message);
  process.exitCode = 1;
} finally {
  await client.close();
}
