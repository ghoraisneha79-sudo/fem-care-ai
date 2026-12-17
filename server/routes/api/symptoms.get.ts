import { defineHandler } from "nitro";
import { day as calendarDay } from "../../utils/validation";
import { createError, getQuery } from "nitro/h3";
import { sql } from "../../utils/db";

export default defineHandler(async (event) => {
  const query = getQuery(event);
  const day = query.day;
  if (day !== undefined && !calendarDay.safeParse(day).success) {
    throw createError({ statusCode: 400, statusMessage: "Invalid day" });
  }
  if (day) return sql`SELECT id, symptom_code, severity, to_char(recorded_on, 'YYYY-MM-DD') AS recorded_on FROM health_symptoms WHERE user_id = ${event.context.userId as string} AND recorded_on = ${day} ORDER BY created_at DESC`;
  return sql`SELECT id, symptom_code, severity, to_char(recorded_on, 'YYYY-MM-DD') AS recorded_on FROM health_symptoms WHERE user_id = ${event.context.userId as string} ORDER BY recorded_on DESC LIMIT 500`;
});
