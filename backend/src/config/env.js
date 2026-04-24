import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default("127.0.0.1"),
  FRONTEND_URLS: z.string().min(1),
  JWT_SECRET: z.string().min(12),
  DEMO_PASSWORD: z.string().default("SkillBridge123!"),
});

export const env = envSchema.parse(process.env);
export const allowedOrigins = env.FRONTEND_URLS.split(",").map((value) => value.trim()).filter(Boolean);
