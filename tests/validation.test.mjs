import test from "node:test";
import assert from "node:assert/strict";
import { cycle, consent, checkIn, dataset } from "../server/utils/validation.ts";
import { normalizeAuthCookieHeader } from "../server/utils/session.ts";

test("calendar dates and ordering", () => {
  assert.ok(cycle.safeParse({start_date:"2024-02-29"}).success);
  for (const value of [{start_date:"2025-02-29"}, {start_date:"0000-01-01"},
    {start_date:"2024-01-02", end_date:"2024-01-01"}, {start_date:"2024-01-01", user_id:"other"}])
    assert.equal(cycle.safeParse(value).success, false);
});
test("reject invalid payloads", () => {
  assert.equal(consent.safeParse({purpose:"ml_analysis", granted:true, policy_version:" "}).success,false);
  assert.equal(checkIn.safeParse({symptoms:["fatigue"], severity:11}).success,false);
  assert.equal(dataset.safeParse({dataset_name:"test",rows:[null]}).success,false);
});
test("preview cookies stay separate from HTTPS cookies", () => {
  const both = "__Secure_a=test; __Secure-a=live";
  assert.equal(normalizeAuthCookieHeader(both,true),"__Secure-a=test");
  assert.equal(normalizeAuthCookieHeader(both,false),"__Secure-a=live");
});

import { connectionUri, storageCode } from "../server/utils/storage.ts";

test("accept Neon URI or quoted copy, reject shell fragments", () => {
  const uri = "postgresql://fixture:test@db.invalid/neondb?sslmode=require";
  for (const raw of [uri, " " + uri + "\n", "psql '" + uri + "'", 'DATABASE_URL="' + uri + '"'])
    assert.equal(connectionUri(raw),uri);
  for (const raw of [undefined, "", "https://db.invalid", "psql '" + uri + "'; echo test"])
    assert.equal(connectionUri(raw),null);
});
test("storage failures expose only stable categories", () => {
  for (const [code, expected] of Object.entries({ "28P01":"DB_AUTH", "42501":"DB_ACCESS",
    "42P01":"DB_SCHEMA", "23514":"DB_CONSTRAINT", "private":"DB_QUERY" }))
    assert.equal(storageCode({code, message:"private"}),expected);
});
