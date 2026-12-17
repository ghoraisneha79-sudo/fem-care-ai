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
