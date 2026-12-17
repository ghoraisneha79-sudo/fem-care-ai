import { defineHandler } from "nitro";
import { createError, getRequestHeader, getRequestURL } from "nitro/h3";
import { getSessionFromCookie } from "../utils/session";

export default defineHandler(async (event) => {
  const pathname = getRequestURL(event).pathname;
  if (!pathname.startsWith("/api/")) return;
  event.res.headers.set("Cache-Control", "private, no-store");
  if (pathname.startsWith("/api/auth/")) return;
  if (event.method !== "GET" && getRequestHeader(event, "sec-fetch-site") === "cross-site") {
    throw createError({ statusCode: 403, statusMessage: "Cross-site request denied" });
  }
  const session = await getSessionFromCookie(getRequestHeader(event, "cookie") ?? null, getRequestURL(event).protocol === "http:")
    .catch(() => { throw createError({ statusCode: 503, statusMessage: "Session unavailable" }); });
  if (!session?.user) throw createError({ statusCode: 401, statusMessage: "Unauthorized" });
  // A stale tab must not read or write under a newly switched cookie.
  const expected = getRequestHeader(event, "x-expected-user");
  if (expected !== undefined && expected !== session.user.id) {
    throw createError({ statusCode: 401, statusMessage: "Session changed" });
  }
  event.context.userId = session.user.id;
});
