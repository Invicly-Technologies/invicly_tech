import { test } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { middleware } from "../src/middleware";

const req = (url: string, host: string) => new NextRequest(url, { headers: { host } });

test("invicly.com redirects to www.invicly.com with the same path and query", () => {
  const res = middleware(req("https://invicly.com/learn/paths/sql-postgresql/?ref=x", "invicly.com"));
  assert.equal(res.status, 308);
  assert.equal(res.headers.get("location"), "https://www.invicly.com/learn/paths/sql-postgresql/?ref=x");
});

test("www.invicly.com and other hosts pass through", () => {
  for (const host of ["www.invicly.com", "invicly-web-458113946612.us-east1.run.app", "localhost:3000"]) {
    const res = middleware(req(`https://${host}/about/`, host));
    assert.equal(res.headers.get("location"), null, host);
    assert.equal(res.headers.get("x-middleware-next"), "1", host);
  }
});
