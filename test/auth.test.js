"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { hashToken, generateToken, generateApiKey, isApiKey, isGuestKey, getUserKey } = require("../api/auth.js");

test("hashToken is deterministic and does not reveal the token", () => {
    const token = generateToken();
    assert.equal(hashToken(token), hashToken(token));
    assert.notEqual(hashToken(token), token);
    assert.equal(hashToken(token).length, 64);
});

test("generateApiKey creates keys accepted by isApiKey", () => {
    const apiKey = generateApiKey();
    assert.ok(isApiKey(apiKey));
    assert.ok(!isApiKey("TEST"));
    assert.ok(!isApiKey("ncb_short"));
});

test("isGuestKey accepts only guest uuid keys", () => {
    assert.ok(isGuestKey("guest:123e4567-e89b-12d3-a456-426614174000"));
    assert.ok(!isGuestKey("guest:TEST"));
    assert.ok(!isGuestKey("TEST"));
});

test("getUserKey supports the legacy Users primary key name", () => {
    assert.equal(getUserKey({ id: "abc" }), "abc");
    assert.equal(getUserKey({ name: "legacy-key" }), "legacy-key");
    assert.equal(getUserKey({ id: "abc", name: "legacy-key" }), "abc");
    assert.equal(getUserKey({}), null);
    assert.equal(getUserKey(null), null);
});
