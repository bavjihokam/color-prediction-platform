import { randomBytes, randomInt } from "node:crypto";
import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify, type JWTPayload } from "jose";

const JWT_SECRET =
  process.env.JWT_SECRET || "dev-only-secret-change-me-before-production";

export interface SessionPayload extends JWTPayload {
  sub: string;
  email: string;
  role: "user" | "admin";
  name: string;
}

export function newId(): string {
  return new ObjectId().toHexString();
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("hex");
}

/** Cryptographically secure, unbiased integer in [0, max). */
export function secureRandomInt(max: number): number {
  return randomInt(max);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setIssuer("color-prediction-platform")
    .setAudience("color-prediction-web")
    .setExpirationTime("7d")
    .sign(new TextEncoder().encode(JWT_SECRET));
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET), {
      issuer: "color-prediction-platform",
      audience: "color-prediction-web",
    });
    if (!payload.sub || (payload.role !== "user" && payload.role !== "admin")) return null;
    return payload as SessionPayload;
  } catch {
    return null;
  }
}
