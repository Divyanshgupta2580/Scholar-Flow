import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { hash } from "bcrypt-ts";

let connection: postgres.Sql | null = null;

export function getDb() {
  if (!connection) {
    const databaseUrl = process.env.POSTGRES_URL;
    if (!databaseUrl) {
      throw new Error("POSTGRES_URL environment variable is not set");
    }
    connection = postgres(databaseUrl, {
      max: 10,
      idle_timeout: 20,
      prepare: false,
    });
  }
  return drizzle(connection);
}

export async function closeDb() {
  if (connection) {
    await connection.end();
    connection = null;
  }
}

export function generateUUID(): string {
  return crypto.randomUUID();
}

export async function generateHashedPassword(password: string): Promise<string> {
  return await hash(password, 12);
}