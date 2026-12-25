import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { verifySameOrigin } from "../../src/authentication/security";

test("verifySameOrigin allows matching localhost origin and blocks cross-origin CSRF requests", () => {
  const validReq = new NextRequest("http://localhost:3000/api/admin/users", {
    method: "PATCH",
    headers: {
      host: "localhost:3000",
      origin: "http://localhost:3000",
    },
  });
  assert.equal(verifySameOrigin(validReq), true);

  const evilOriginReq = new NextRequest("http://localhost:3000/api/admin/users", {
    method: "PATCH",
    headers: {
      host: "localhost:3000",
      origin: "https://attacker.example.com",
    },
  });
  assert.equal(verifySameOrigin(evilOriginReq), false);

  const evilRefererReq = new NextRequest("http://localhost:3000/api/auth/me", {
    method: "PATCH",
    headers: {
      host: "localhost:3000",
      referer: "https://evil-site.test/phish",
    },
  });
  assert.equal(verifySameOrigin(evilRefererReq), false);
});
