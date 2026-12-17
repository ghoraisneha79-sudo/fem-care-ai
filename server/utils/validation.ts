import { z } from "zod";

export const day = z.string().date().refine(value => !value.startsWith("0000"));
export const cycle = z.object({
  start_date: day,
  end_date: day.nullish(),
  flow: z.enum(["light", "medium", "heavy"]).nullish(),
}).strict().refine(value => !value.end_date || value.end_date >= value.start_date);

export const consent = z.object({
  purpose: z.enum(["ml_analysis", "wearable_sync"]),
  policy_version: z.string().trim().min(1).max(64),
  granted: z.boolean(),
}).strict();

export const checkIn = z.object({
  symptoms: z.array(z.enum(["cramps", "headache", "bloating", "fatigue", "mood_low",
    "mood_good", "tender_breasts", "sleep_disruption", "libido_change"])).min(1).max(9),
  recorded_on: day.optional(),
  severity: z.number().int().min(1).max(10),
}).strict();

export const dataset = z.object({
  dataset_name: z.string().trim().min(1).max(120),
  rows: z.array(z.record(z.union([z.number().finite(), z.string(), z.boolean(), z.null()])))
    .min(1).max(5000),
}).strict();
