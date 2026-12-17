// Loopback-only test upstream. Never use production credentials.
import { createServer } from "node:http";
import { once } from "node:events";
delete process.env.DATABASE_URL;
const auth = createServer((req, res) => {
  res.setHeader("Content-Type", "application/json");
  const cookie = req.headers.cookie;
  if (cookie === "fixture=down") res.statusCode = 500;
  res.end(JSON.stringify(cookie === "fixture=valid" ? {
    user: { id: "synthetic", email: "test@example.invalid", name: "Fixture" },
    session: { userId: "synthetic", expiresAt: new Date(Date.now() + 60000) }
  } : null));
});
auth.listen(0, "127.0.0.1");
await once(auth, "listening");
process.env.NEON_AUTH_BASE_URL = "http://127.0.0.1:" + auth.address().port;
process.env.NITRO_HOST = "127.0.0.1";
process.env.NITRO_PORT = "32100";
await import("../.output/server/index.mjs");
