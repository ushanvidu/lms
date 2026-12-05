import { defineConfig } from "prisma/config";

// Prisma CLI does not read .env by itself in v7. Node's built-in loader avoids a dotenv dependency;
// in CI / on Vercel the variables are already in the environment and no file exists.
try {
  process.loadEnvFile(".env");
} catch {
  // no .env file: rely on the real environment
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations need a direct (non-pooled) connection on Supabase.
    url: process.env.DIRECT_URL || process.env.DATABASE_URL || "",
  },
});
