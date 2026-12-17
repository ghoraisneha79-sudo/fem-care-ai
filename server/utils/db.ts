import { neon } from "@neondatabase/serverless";
import { createError } from "nitro/h3";
import { connectionUri, storageCode } from "./storage";

function unavailable(code: string): never {
  throw createError({ statusCode: 503, statusMessage: `Storage unavailable (${code})` });
}

export async function sql(strings: TemplateStringsArray, ...values: unknown[]) {
  const raw = process.env.DATABASE_URL;
  const uri = connectionUri(raw);
  if (!uri) return unavailable(raw?.trim() ? "DB_FORMAT" : "DB_MISSING");
  let query;
  try {
    query = neon(uri);
  } catch {
    return unavailable("DB_FORMAT");
  }
  try {
    return await query(strings, ...values);
  } catch (error) {
    return unavailable(storageCode(error));
  }
}
