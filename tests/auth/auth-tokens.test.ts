import test from "node:test";
import assert from "node:assert/strict";
import { signSessionToken, verifySessionToken } from "../../src/authentication/session-token";

test("signSessionToken and verifySessionToken preserve payload fields", async () => {
  const token = await signSessionToken({
    userId: "user_test_1",
    email: "traveler@example.com",
    name: "Aarav Sharma",
    role: "USER",
    verified: true,
  });

  assert.equal(typeof token, "string");
  assert.ok(token.split(".").length === 3);

  const decoded = await verifySessionToken(token);
  assert.ok(decoded);
  assert.equal(decoded.userId, "user_test_1");
  assert.equal(decoded.email, "traveler@example.com");
  assert.equal(decoded.name, "Aarav Sharma");
  assert.equal(decoded.role, "USER");
  assert.equal(decoded.verified, true);
});

test("verifySessionToken returns null for tampered or invalid tokens", async () => {
  const decoded = await verifySessionToken("invalid.jwt.token");
  assert.equal(decoded, null);
});
