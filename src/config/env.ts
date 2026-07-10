import { z } from 'zod';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';

// Load .env if present
const envPath = path.resolve(process.cwd(), '.env');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else {
  dotenv.config();
}

const envSchema = z.object({
  NETLIFY_ACCESS_TOKEN: z.string().min(1, 'NETLIFY_ACCESS_TOKEN is required'),
  VERCEL_ACCESS_TOKEN: z.string().optional(),
});

export function getEnv() {
  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error('Environment validation failed:');
    for (const error of result.error.errors) {
      console.error(`- ${error.path.join('.')}: ${error.message}`);
    }
    process.exit(1);
  }
  return result.data;
}
