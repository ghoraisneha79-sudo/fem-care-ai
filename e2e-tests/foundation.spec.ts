import { test, expect } from "@playwright/test";

test.skip(!process.env.FOUNDATION_TEST, "Requires local test upstream");

test("Nitro enforces session and validation before storage", async ({ request }) => {
  for (const path of ["cycles","consents","symptoms","forecast/cycle","insights/personal"]) {
    expect((await request.get("/api/" + path)).status()).toBe(401);
  }
  const headers = { cookie: "fixture=valid" };
  expect((await request.get("/api/cycles", { headers: { cookie: "fixture=down" } })).status()).toBe(503);
  expect((await request.get("/api/cycles", { headers: { ...headers, "x-expected-user": "other" } })).status()).toBe(401);
  expect((await request.get("/api/symptoms?day=2025-02-30", { headers })).status()).toBe(400);
  expect((await request.post("/api/cycles", { headers, data: "bad" })).status()).toBe(415);
  for (const path of ["cycles","symptoms","kaggle/analyze","consents"]) {
    const result = await request.fetch("/api/" + path, { method: path === "consents" ? "PUT" : "POST", headers, data: {} });
    expect(result.status()).toBe(400);
  }
  const unavailable = await request.get("/api/cycles", { headers });
  expect(unavailable.status()).toBe(503);
  const message = await unavailable.text();
  expect(message).toContain("DB_MISSING");
  expect(message).not.toContain("DATABASE_URL");
});

test("account without history shows no fabricated average", async ({ page, context, baseURL }) => {
  await context.addCookies([{name:"fixture", value:"valid", url:baseURL!}]);
  await page.route("**/api/cycles", route => route.fulfill({json:[]}));
  await page.goto("/");
  await expect(page.getByText("Account-backed cycle history")).toBeVisible();
  await expect(page.getByText("0 records")).toBeVisible();
  await expect(page.getByText("—", {exact:true}).first()).toBeVisible();
});

test("expired session hides the account dashboard", async ({ page, context, baseURL }) => {
  await context.addCookies([{name:"fixture", value:"valid", url:baseURL!}]);
  await page.route("**/api/cycles", route => route.fulfill({json:[]}));
  await page.route("**/api/consents", route => route.fulfill({json:[]}));
  await page.route("**/api/symptoms", route => {
    expect(route.request().headers()["x-expected-user"]).toBe("synthetic");
    return route.fulfill({status:401,json:{}});
  });
  await page.goto("/");
  await expect(page.getByRole("button", {name:"Refresh session"})).toBeVisible();
  await expect(page.getByText("Account-backed cycle history")).toHaveCount(0);
});

test("confirmed cycle insert updates the timeline without a second read", async ({ page, context, baseURL }) => {
  await context.addCookies([{name:"fixture", value:"valid", url:baseURL!}]);
  let reads = 0;
  await page.route("**/api/cycles", route => {
    if (route.request().method() === "POST") {
      return route.fulfill({json:[{id:"fixture-row", ...route.request().postDataJSON()}]});
    }
    reads++;
    return route.fulfill({json:[]});
  });
  await page.goto("/");
  await page.getByRole("button",{name:"Log a cycle update"}).click();
  await expect(page.getByText("Saved to your account.")).toHaveCount(0);
  await page.locator(".cycle-modal").getByRole("button",{name:"Save check-in"}).click();
  await expect(page.getByText("Cycle update synced to your account").first()).toBeVisible();
  await expect(page.getByText("Latest",{exact:true})).toBeVisible();
  expect(reads).toBe(1);
});
