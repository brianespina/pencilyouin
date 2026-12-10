import { config } from "dotenv";
config({ path: ".env.local" });

import { Pool } from "pg";
import { eq } from "drizzle-orm";
import * as schema from "../src/db/schema";
import { drizzle } from "drizzle-orm/node-postgres";
import { randomUUID } from "crypto";
import { hashPassword } from "better-auth/crypto";

const { businesses, user, account } = schema;

function requireEnv(name: string): string {
  const val = process.env[name];
  if (!val) {
    throw new Error(`Missing environment variable ${name}`);
  }

  return val;
}

async function main() {
  const pool = new Pool({ connectionString: requireEnv("DATABASE_URL") });
  const db = drizzle(pool, { schema });

  const ownerEmail = requireEnv("OWNER_EMAIL").trim().toLowerCase();
  const passwordHash = await hashPassword(requireEnv("OWNER_PASSWORD"));

  try {
    await db.transaction(async (tx) => {
      const existing = await tx
        .select({ id: businesses.id })
        .from(businesses)
        .where(eq(businesses.slug, "demo"));

      if (existing[0]) {
        console.log("Demo Business already exists");
        return;
      }

      const business = await tx
        .insert(businesses)
        .values({
          name: "Pencil You In Demo Clinic",
          slug: "demo",
          timezone: "America/New_York",
          currency: "USD",
        })
        .returning({ id: businesses.id });

      const userId = randomUUID();

      await tx.insert(user).values({
        id: userId,
        name: "Demo Owner",
        email: ownerEmail,
        emailVerified: true,
        role: "owner",
        businessId: business[0].id,
      });

      await tx.insert(account).values({
        id: randomUUID(),
        userId,
        accountId: userId,
        providerId: "credential",
        password: passwordHash,
      });

      console.log(`Seeded business ${business[0].id} with owner ${ownerEmail}`);
    });
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
