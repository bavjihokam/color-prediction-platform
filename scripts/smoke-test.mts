/**
 * End-to-end smoke test for the service layer.
 * Run with: pnpm test:smoke
 * Uses an isolated local database file so it never touches production data.
 */
import path from "node:path";
import assert from "node:assert/strict";

const tmp = process.env.TMPDIR || "/data/user/0/ai.antigem/files/usr/tmp";
process.env.LOCAL_DB_FILE = path.join(tmp, `colorplay-smoke-${Date.now()}.json`);
process.env.JWT_SECRET = "smoke-test-secret";
process.env.ADMIN_EMAIL = "admin@smoke.test";
process.env.ADMIN_PASSWORD = "SmokeAdmin@123";

const { getDb, getSettings } = await import("../lib/db/index.ts");
const {
  registerUser,
  loginUser,
  changePassword,
  updateProfile,
  claimDailyBonus,
} = await import("../lib/services/auth-service.ts");
const {
  getActiveRound,
  placePrediction,
  forceSettleRound,
  getRoundById,
  getUserPredictions,
  getRecentRounds,
  getLeaderboard,
  getDashboardData,
  drawResult,
} = await import("../lib/services/game-service.ts");
const {
  getWalletSummary,
  adjustUserCoins,
  getUserTransactions,
} = await import("../lib/services/wallet-service.ts");
const {
  getAdminAnalytics,
  listUsers,
  toggleUserStatus,
  updateGameSettings,
  getAdminLogs,
  setForcedResult,
  createUserByAdmin,
  changeUserRole,
} = await import("../lib/services/admin-service.ts");
const {
  createPaymentOrder,
  verifyAndProcessSandboxPayment,
  calculateSandboxSignature,
  createCoinRequest,
  resolveCoinRequest,
  listUserPaymentOrders,
  listUserSubscriptions,
  listAllPaymentOrders,
  listAllSubscriptions,
  listUserCoinRequests,
} = await import("../lib/services/payment-service.ts");

let passed = 0;
function ok(label: string) {
  passed += 1;
  console.log(`  ✓ ${label}`);
}
async function fails(label: string, fn: () => Promise<unknown>) {
  try {
    await fn();
    throw new Error(`Expected failure: ${label}`);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Expected failure")) throw error;
    ok(label);
  }
}

const stamp = Date.now();
const emailA = `player-a-${stamp}@smoke.test`;
const emailB = `player-b-${stamp}@smoke.test`;

console.log("\n▶ ColorPlay smoke test\n");

// 1. Registration and welcome bonus
const registration = await registerUser({
  name: "Alpha Player",
  email: emailA,
  password: "PlayerPass123",
  phone: "+10000000001",
});
assert.equal(registration.user.coins, 1000);
assert.equal(registration.user.role, "user");
assert.ok(registration.token.length > 40);
ok("register user + welcome bonus + JWT");

const second = await registerUser({
  name: "Beta Player",
  email: emailB,
  password: "PlayerPass123",
  phone: "",
});
ok("register second user");

await fails("duplicate email rejected", () =>
  registerUser({ name: "Dup", email: emailA, password: "PlayerPass123", phone: "" }),
);

// 2. Login / auth
const login = await loginUser({ email: emailA, password: "PlayerPass123" });
assert.equal(login.user._id, registration.user._id);
ok("login with correct password");
await fails("wrong password rejected", () => loginUser({ email: emailA, password: "WrongPass123" }));

const adminLogin = await loginUser({ email: "admin@smoke.test", password: "SmokeAdmin@123" });
assert.equal(adminLogin.user.role, "admin");
ok("admin login");

// 3. Active round and predictions
const round = await getActiveRound();
assert.ok(round && round.status === "betting");
ok("active 60-second round exists");

const prediction = await placePrediction(registration.user._id, {
  roundId: round._id,
  color: "red",
  amount: 100,
});
assert.equal(prediction.balance, 900);
ok("place prediction debits wallet");

await fails("duplicate prediction in same round rejected", () =>
  placePrediction(registration.user._id, { roundId: round._id, color: "green", amount: 50 }),
);
await fails("oversized bet rejected", () =>
  placePrediction(second.user._id, { roundId: round._id, color: "green", amount: 999999 }),
);

const secondPrediction = await placePrediction(second.user._id, {
  roundId: round._id,
  color: "green",
  amount: 50,
});
assert.equal(secondPrediction.balance, 950);
ok("second player prediction");

// 4. Settlement
const settlement = await forceSettleRound(round._id, adminLogin.user._id);
assert.ok(["red", "green", "violet"].includes(settlement.result));
assert.equal(settlement.predictions, 2);
ok(`round settled with secure result (${settlement.result})`);

const settledRound = await getRoundById(round._id);
assert.equal(settledRound?.status, "settled");
assert.equal(settledRound?.result, settlement.result);
ok("round result persisted");

const nextRound = await getActiveRound();
assert.ok(nextRound && nextRound._id !== round._id && nextRound.roundNo === round.roundNo + 1);
ok("next round auto-created");

const allPredictions = await getUserPredictions(registration.user._id);
assert.equal(allPredictions[0].status, settlement.result === "red" ? "won" : "lost");
ok("prediction status settled");

// 5. Wallet ledger
const wallet = await getWalletSummary(registration.user._id);
assert.ok(wallet.transactions.some((tx) => tx.type === "prediction_debit"));
assert.ok(wallet.series.length === 7);
ok("wallet ledger + 7-day chart series");

const adjusted = await adjustUserCoins(registration.user._id, 250, "Smoke test credit", adminLogin.user._id);
assert.equal(adjusted.balance, wallet.coins + 250);
ok("admin coin adjustment");
await fails("over-deduction rejected", () =>
  adjustUserCoins(registration.user._id, -1_000_000, "Should fail", adminLogin.user._id),
);

const bonus = await claimDailyBonus(registration.user._id);
assert.equal(bonus.amount, 100);
ok("daily bonus claim");
await fails("double daily bonus rejected", () => claimDailyBonus(registration.user._id));

// 6. Profile & password
await updateProfile(registration.user._id, { name: "Alpha Updated", phone: "+10000000009" });
const relogin = await loginUser({ email: emailA, password: "PlayerPass123" });
assert.equal(relogin.user.name, "Alpha Updated");
ok("profile update");
await changePassword(registration.user._id, "PlayerPass123", "NewPlayerPass456");
await loginUser({ email: emailA, password: "NewPlayerPass456" });
ok("password change + login with new password");

// 7. Admin operations
const users = await listUsers("player-a");
assert.equal(users.length, 1);
ok("admin user search");
const toggled = await toggleUserStatus(users[0]._id, adminLogin.user._id, adminLogin.user.email);
assert.equal(toggled.isActive, false);
await fails("suspended user cannot bet", () =>
  placePrediction(registration.user._id, { roundId: nextRound._id, color: "red", amount: 10 }),
);
await toggleUserStatus(users[0]._id, adminLogin.user._id, adminLogin.user.email);
ok("suspend / reactivate user + authorization enforced");

const settings = await getSettings();
const updatedSettings = await updateGameSettings(
  {
    roundDurationSec: 45,
    minBet: 5,
    maxBet: 5000,
    welcomeBonus: 500,
    dailyBonus: 50,
    probabilities: { red: 50, green: 40, violet: 10 },
    multipliers: { red: 2, green: 2, violet: 4 },
    maintenanceMode: false,
  },
  adminLogin.user._id,
  adminLogin.user.email,
);
assert.equal(updatedSettings.roundDurationSec, 45);
ok("game configuration update");

const logs = await getAdminLogs();
console.log(`    (admin log actions: ${logs.map((entry) => entry.action).join(", ") || "none"})`);
assert.ok(logs.length >= 3);
ok("admin activity logs persisted");

const analytics = await getAdminAnalytics();
assert.equal(analytics.totalUsers, 2);
assert.ok(analytics.totalRounds >= 1);
ok("admin analytics aggregation");

const leaderboard = await getLeaderboard();
assert.equal(leaderboard.length, 2);
ok("leaderboard");

const dashboard = await getDashboardData(registration.user._id);
assert.ok(dashboard.activeRound && dashboard.recentRounds.length >= 1);
ok("dashboard aggregate data");

// 7a. Admin user creation and role management
const madeUser = await createUserByAdmin(
  {
    name: "Admin Created",
    email: `adminmade-${stamp}@smoke.test`,
    password: "MadePass123",
    phone: "",
    role: "user",
    coins: 250,
  },
  adminLogin.user._id,
  adminLogin.user.email,
);
assert.equal(madeUser.role, "user");
assert.equal(madeUser.coins, 250);
ok("admin creates user with initial coins");

const promoted = await changeUserRole(madeUser._id, "admin", adminLogin.user._id, adminLogin.user.email);
assert.equal(promoted.role, "admin");
ok("admin can promote user to admin");

const demoted = await changeUserRole(madeUser._id, "user", adminLogin.user._id, adminLogin.user.email);
assert.equal(demoted.role, "user");
ok("admin can demote another admin");

await fails("admin cannot change own role", () =>
  changeUserRole(adminLogin.user._id, "user", adminLogin.user._id, adminLogin.user.email),
);

// 7b. Admin forced winning colour (before settlement)
const forceRound = await getActiveRound();
assert.ok(forceRound);
await setForcedResult(forceRound._id, "green", adminLogin.user._id, adminLogin.user.email);
const forcedSettlement = await forceSettleRound(forceRound._id, adminLogin.user._id);
assert.equal(forcedSettlement.result, "green");
assert.equal(forcedSettlement.forced, true);
ok("admin winning-colour override applied at settlement");

const logsAfterForce = await getAdminLogs();
assert.ok(logsAfterForce.some((entry) => entry.action === "force_result"));
ok("forced result written to admin audit log");

const publicRecent = await getRecentRounds(3);
assert.ok(publicRecent.length > 0 && !("forcedResult" in publicRecent[0]));
ok("override field stripped from player-facing round data");

// 8. Secure RNG distribution sanity
const counts: Record<string, number> = { red: 0, green: 0, violet: 0 };
for (let i = 0; i < 10_000; i += 1) counts[drawResult(settings)] += 1;
assert.ok(counts.red > 4000 && counts.red < 6000, `red distribution: ${counts.red}`);
assert.ok(counts.violet > 500 && counts.violet < 1500, `violet distribution: ${counts.violet}`);
ok("cryptographic RNG respects configured weights");

// 9. Demo QR coin top-up (no real money)
const {
  createDemoOrder,
  confirmDemoOrder,
  listUserOrders,
} = await import("../lib/services/coin-order-service.ts");
const demoOrder = await createDemoOrder(registration.user._id, "starter");
assert.ok(demoOrder.qrDataUrl.startsWith("data:image/png;base64,"));
assert.ok(!demoOrder.payload.includes("upi://") && !demoOrder.payload.includes("https://"));
ok("demo QR created with non-payment reference");

const beforeUser = await (await getDb()).collections.users.findOne({ _id: registration.user._id });
const confirmed = await confirmDemoOrder(registration.user._id, demoOrder.order._id);
assert.equal(confirmed.coins, 250);
assert.equal(confirmed.balance, (beforeUser?.coins ?? 0) + 250);
ok("demo QR confirmation credits virtual coins");

await fails("demo order cannot be confirmed twice", () =>
  confirmDemoOrder(registration.user._id, demoOrder.order._id),
);
const orders = await listUserOrders(registration.user._id);
assert.equal(orders[0].status, "paid");
ok("demo order history recorded");

// 14. Payment Wallet (INR) — UPI sandbox orders, signature verification, separation
const coinsBeforePayment = (await (await getDb()).collections.users.findOne({ _id: registration.user._id }))?.coins;

const upiOrder = await createPaymentOrder(registration.user._id, "sub_std");
assert.equal(upiOrder.order.amount, 50);
assert.equal(upiOrder.order.status, "created");
ok("create UPI sandbox payment order (₹50 subscription)");

await fails("invalid HMAC signature rejects payment", () =>
  verifyAndProcessSandboxPayment(upiOrder.order._id, "deadbeef".repeat(8), upiOrder.payload.timestamp, true),
);
const afterBadSig = await (await getDb()).collections.paymentOrders.findOne({ _id: upiOrder.order._id });
assert.equal(afterBadSig?.status, "failed");
ok("tampered webhook signature marked payment failed");

const upiOrder2 = await createPaymentOrder(registration.user._id, "sub_std");
const captured = await verifyAndProcessSandboxPayment(
  upiOrder2.order._id,
  upiOrder2.payload.signature,
  upiOrder2.payload.timestamp,
  true,
);
assert.equal(captured.ok, true);
const pWallet = await (await getDb()).collections.paymentWallets.findOne({ userId: registration.user._id });
assert.equal(pWallet?.totalPaidInr, 50);
ok("valid HMAC signature captures payment into Payment Wallet (₹50)");

const coinsAfterPayment = (await (await getDb()).collections.users.findOne({ _id: registration.user._id }))?.coins;
assert.equal(coinsAfterPayment, coinsBeforePayment);
ok("STRICT SEPARATION: UPI payment did NOT change Game Wallet coins");

await fails("payment cannot be captured twice (duplicate webhook)", () =>
  verifyAndProcessSandboxPayment(upiOrder2.order._id, upiOrder2.payload.signature, upiOrder2.payload.timestamp, true),
);
ok("duplicate payment webhook rejected");

const userSubs = await listUserSubscriptions(registration.user._id);
assert.equal(userSubs.length, 1);
assert.equal(userSubs[0].status, "active");
ok("successful subscription payment grants digital subscription entitlement");

const declinedOrder = await createPaymentOrder(registration.user._id, "sub_micro");
const declined = await verifyAndProcessSandboxPayment(
  declinedOrder.order._id,
  declinedOrder.payload.signature,
  declinedOrder.payload.timestamp,
  false,
);
assert.equal(declined.ok, false);
const pWallet2 = await (await getDb()).collections.paymentWallets.findOne({ userId: registration.user._id });
assert.equal(pWallet2?.totalPaidInr, 50);
ok("gateway-declined payment never credits Payment Wallet");

assert.ok(calculateSandboxSignature("order_x", 10, 123).length === 64);
ok("sandbox HMAC-SHA256 signature is 64 hex chars");

const allPayOrders = await listAllPaymentOrders();
assert.ok(allPayOrders.length >= 3);
const allSubs = await listAllSubscriptions();
assert.equal(allSubs.length, 1);
ok("admin payment + subscription lists populated");

// 15. Virtual coin request with admin approval (Game Wallet only)
const coinsBeforeRequest = (await (await getDb()).collections.users.findOne({ _id: registration.user._id }))?.coins ?? 0;
const coinReq = await createCoinRequest(registration.user._id, 300, "Testing admin approval flow");
assert.equal(coinReq.status, "pending");
const coinsAfterRequest = (await (await getDb()).collections.users.findOne({ _id: registration.user._id }))?.coins;
assert.equal(coinsAfterRequest, coinsBeforeRequest);
ok("coin request submitted without immediately crediting coins");

await fails("invalid coin request amount rejected", () =>
  createCoinRequest(registration.user._id, 999999, "Too large"),
);

const resolved = await resolveCoinRequest(
  coinReq._id,
  "approved",
  adminLogin.user._id,
  adminLogin.user.email,
  "Approved for testing",
);
assert.equal(resolved.action, "approved");
const coinsAfterApproval = (await (await getDb()).collections.users.findOne({ _id: registration.user._id }))?.coins;
assert.equal(coinsAfterApproval, coinsBeforeRequest + 300);
ok("admin approval credits virtual coins to Game Wallet only");

await fails("coin request cannot be resolved twice", () =>
  resolveCoinRequest(coinReq._id, "approved", adminLogin.user._id, adminLogin.user.email),
);
ok("duplicate coin request resolution rejected");

const reqList = await listUserCoinRequests(registration.user._id);
assert.equal(reqList[0].status, "approved");
ok("coin request history records admin resolution");

const pWallet3 = await (await getDb()).collections.paymentWallets.findOne({ userId: registration.user._id });
assert.equal(pWallet3?.totalPaidInr, 50);
assert.equal((await (await getDb()).collections.users.findOne({ _id: registration.user._id }))?.coins, coinsBeforeRequest + 300);
ok("FINAL SEPARATION CHECK: ₹ wallet and virtual coins remain independent");

const db = await getDb();
await db.close();

console.log(`\n✅ ${passed} checks passed. All core workflows are functional.\n`);
