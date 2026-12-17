import { createError, type H3Event } from "nitro/h3";
import type { ZodType } from "zod";

export async function parseBody<T>(event: H3Event, schema: ZodType<T>): Promise<T> {
  if (event.req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw createError({ statusCode: 415, statusMessage: "JSON required" });
  }
  const result = schema.safeParse(await event.req.json().catch(() => null));
  if (!result.success) throw createError({ statusCode: 400, statusMessage: "Invalid request" });
  return result.data;
}
