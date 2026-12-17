import { defineHandler } from "nitro";
import { sql } from "../../utils/db";
import { parseBody } from "../../utils/body";
import { consent } from "../../utils/validation";

export default defineHandler(async (event) => {
  const body = await parseBody(event, consent);
  return sql`INSERT INTO health_consents (user_id, purpose, granted, policy_version) VALUES (${event.context.userId as string}, ${body.purpose}, ${body.granted}, ${body.policy_version}) ON CONFLICT (user_id, purpose) DO UPDATE SET granted = EXCLUDED.granted, policy_version = EXCLUDED.policy_version, updated_at = NOW() RETURNING purpose, granted, policy_version`;
});
