import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),

  TELEGRAM_BOT_TOKEN: z.string().min(1, 'TELEGRAM_BOT_TOKEN is required'),

  OLLAMA_URL: z.string().url().default('http://localhost:11434'),
  LLM_PROVIDER: z.literal('ollama').default('ollama'),
  LLM_MODEL: z.string().default('llama3.1'),

  EMBEDDING_PROVIDER: z.literal('ollama').default('ollama'),
  EMBEDDING_MODEL: z.string().default('nomic-embed-text'),

  QDRANT_URL: z.string().url().default('http://localhost:6333'),
  QDRANT_COLLECTION: z.string().default('travel_documents'),

  DOCUMENT_STORAGE_PATH: z.string().default('./data/documents'),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(20),

  CHUNK_SIZE: z.coerce.number().int().positive().default(1000),
  CHUNK_OVERLAP: z.coerce.number().int().nonnegative().default(150),

  RETRIEVAL_TOP_K: z.coerce.number().int().positive().default(5),

  OSRM_URL: z.string().url().default('http://router.project-osrm.org'),
  NOMINATIM_URL: z.string().url().default('https://nominatim.openstreetmap.org'),

  DATABASE_URL: z
    .string()
    .default('postgresql://travel:travel@localhost:5432/travel_copilot'),

  FUEL_LEVEL_TIME: z.coerce.number().int().positive().default(30),
});

function loadConfig() {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    console.error('❌ Invalid environment configuration:');
    console.error(parsed.error.flatten().fieldErrors);
    process.exit(1);
  }

  return parsed.data;
}

export const config = loadConfig();
export type AppConfig = typeof config;
