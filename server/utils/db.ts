import { neon } from "@neondatabase/serverless";
import { createError } from "nitro/h3";

// Resolve configuration only after authentication and validation.
export async function sql(strings: TemplateStringsArray, ...values: unknown[]) {
  try {
    const query = neon(process.env.DATABASE_URL!);
    return await query(strings, ...values);
  } catch {
    throw createError({ statusCode: 503, statusMessage: "Storage unavailable" });
  }
}
