import { defineHandler } from "nitro";
import { sql } from "../../utils/db";
import { parseBody } from "../../utils/body";
import { cycle } from "../../utils/validation";

export default defineHandler(async (event) => {
  const body = await parseBody(event, cycle);
  return sql`INSERT INTO health_cycles (user_id, start_date, end_date, flow) VALUES (${event.context.userId as string}, ${body.start_date}, ${body.end_date ?? null}, ${body.flow ?? null}) RETURNING id, to_char(start_date, 'YYYY-MM-DD') AS start_date, to_char(end_date, 'YYYY-MM-DD') AS end_date, flow`;
});
