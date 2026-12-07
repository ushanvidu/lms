import { existsSync } from "node:fs";

// The db project talks to the database in .env (local Docker Postgres, port 5434).
if (existsSync(".env")) process.loadEnvFile(".env");
if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set: copy .env.example to .env and run `npm run db:up`");
