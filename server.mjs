import { createServer } from "node:http";
import next from "next";
import nextEnv from "@next/env";
import { Server as SocketIOServer } from "socket.io";
import { settleDueRounds } from "./lib/services/game-service.ts";

// Load .env.local before reading PORT / CORS / DB settings. Next does this
// during app.prepare(), which is too late for the HTTP listener below.
const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const dev = process.env.NODE_ENV !== "production";
const hostname = process.env.HOSTNAME || "0.0.0.0";
const port = Number.parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();
await app.prepare();

const server = createServer((req, res) => {
  if (req.url === "/health") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ ok: true, uptime: process.uptime(), socket: true }));
    return;
  }
  return handle(req, res);
});

const rawOrigins =
  process.env.SOCKET_CORS_ORIGIN ||
  process.env.NEXT_PUBLIC_SITE_URL ||
  `http://localhost:${port}`;
const origins = rawOrigins.split(",").map((value) => value.trim()).filter(Boolean);

const io = new SocketIOServer(server, {
  path: "/socket.io",
  cors: {
    origin: origins.includes("*") ? "*" : origins,
    methods: ["GET", "POST"],
  },
});

// Shared with server actions and the game engine through globalThis.
globalThis.__colorIO = io;

io.on("connection", (socket) => {
  socket.join("game");
  const auth = socket.handshake.auth || {};
  if (auth.role === "admin") socket.join("admin");
  if (typeof auth.userId === "string") socket.join(`user:${auth.userId}`);
  socket.emit("server:hello", { time: Date.now(), backend: "colorplay" });
  socket.on("subscribe", (payload) => {
    const rooms = Array.isArray(payload?.rooms) ? payload.rooms : [];
    for (const room of rooms) {
      if (room === "game" || room === "admin") socket.join(room);
    }
  });
});

let ticking = false;
async function tick() {
  if (ticking) return;
  ticking = true;
  try {
    await settleDueRounds();
  } catch (error) {
    console.error("[game-engine] settlement tick failed:", error);
  } finally {
    ticking = false;
  }
}

void tick();
const timer = setInterval(tick, 1000);

server.listen(port, hostname, () => {
  console.log(`> ColorPlay ready on http://${hostname}:${port} (${dev ? "development" : "production"})`);
});

function shutdown() {
  clearInterval(timer);
  io.close();
  server.close(() => process.exit(0));
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
