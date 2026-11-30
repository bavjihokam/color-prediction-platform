import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address").max(120);
export const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(100);
export const nameSchema = z.string().trim().min(2, "Name must be at least 2 characters").max(50);
export const colorSchema = z.enum(["red", "green", "violet"]);

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  phone: z.string().trim().max(20).optional().default(""),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required"),
});

export const predictionSchema = z.object({
  roundId: z.string().min(1),
  color: colorSchema,
  amount: z.number().int().positive().max(1_000_000),
});

export const profileSchema = z.object({
  name: nameSchema,
  phone: z.string().trim().max(20),
});

export const passwordChangeSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: passwordSchema,
});

export const settingsSchema = z.object({
  roundDurationSec: z.coerce.number().int().min(10).max(600),
  minBet: z.coerce.number().int().min(1),
  maxBet: z.coerce.number().int().min(2),
  welcomeBonus: z.coerce.number().int().min(0),
  dailyBonus: z.coerce.number().int().min(0),
  probabilities: z.object({
    red: z.coerce.number().int().min(0),
    green: z.coerce.number().int().min(0),
    violet: z.coerce.number().int().min(0),
  }),
  multipliers: z.object({
    red: z.coerce.number().min(1),
    green: z.coerce.number().min(1),
    violet: z.coerce.number().min(1),
  }),
  maintenanceMode: z.boolean(),
}).refine((v) => v.maxBet > v.minBet, {
  message: "Maximum bet must be greater than minimum bet",
  path: ["maxBet"],
}).refine((v) => v.probabilities.red + v.probabilities.green + v.probabilities.violet > 0, {
  message: "Total probability must be greater than zero",
  path: ["probabilities"],
});

export const adminCreateUserSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
  phone: z.string().trim().max(20).optional().default(""),
  role: z.enum(["user", "admin"]),
  coins: z.coerce.number().int().min(0).max(1_000_000),
});

export type AdminCreateUserInput = z.infer<typeof adminCreateUserSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type PredictionInput = z.infer<typeof predictionSchema>;
export type ProfileInput = z.infer<typeof profileSchema>;
export type SettingsInput = z.infer<typeof settingsSchema>;
