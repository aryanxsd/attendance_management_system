import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default("127.0.0.1"),
  FRONTEND_URL: z.string().url(),
  JWT_SECRET: z.string().min(12),
  DEMO_PASSWORD: z.string().default("SkillBridge123!"),
});

export const env = envSchema.parse(process.env);
