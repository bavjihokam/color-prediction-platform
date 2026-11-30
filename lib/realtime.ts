/**
 * Bridge between the Next.js server actions / game scheduler and the
 * Socket.IO server created in server.mjs. Both share the same Node process.
 */

interface Emitter {
  emit(event: string, payload: unknown): void;
  to(room: string): Emitter;
}

declare global {
  // eslint-disable-next-line no-var
  var __colorIO: Emitter | undefined;
}

export function getIO(): Emitter | null {
  return globalThis.__colorIO ?? null;
}

export function emitGame(event: string, payload: unknown): void {
  getIO()?.to("game").emit(event, payload);
}

export function emitAdmin(event: string, payload: unknown): void {
  getIO()?.to("admin").emit(event, payload);
}

export function emitUser(userId: string, event: string, payload: unknown): void {
  getIO()?.to(`user:${userId}`).emit(event, payload);
}
