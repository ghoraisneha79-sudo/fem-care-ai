import { defineHandler } from "nitro";
import { sql } from "../../utils/db";
import { parseBody } from "../../utils/body";
import { checkIn } from "../../utils/validation";

export default defineHandler(async (event) => {
  const body = await parseBody(event, checkIn);
  const symptoms = [...new Set(body.symptoms)];
  const recordedOn = body.recorded_on ?? new Date().toISOString().slice(0, 10);
  const entries = symptoms.map((symptom_code) => ({ symptom_code, severity: body.severity, recorded_on: recordedOn }));
  return sql`INSERT INTO health_symptoms (user_id, symptom_code, severity, recorded_on) SELECT ${event.context.userId as string}, item.symptom_code, item.severity, item.recorded_on FROM jsonb_to_recordset(${JSON.stringify(entries)}::jsonb) AS item(symptom_code text, severity integer, recorded_on date) RETURNING id, symptom_code, severity, to_char(recorded_on, 'YYYY-MM-DD') AS recorded_on`;
});
