"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { validateChatInput, validateLoginInput, validateRegisterInput } = require("../api/validation.js");

test("validateChatInput accepts a normal message and trims it", () => {
    const result = validateChatInput("  Cześć!  ", "TEST");
    assert.equal(result.error, undefined);
    assert.equal(result.value.sentence, "Cześć!");
});

test("validateChatInput rejects non-text and oversized messages", () => {
    assert.ok(validateChatInput(["Cześć"], "TEST").error);
    assert.ok(validateChatInput({ text: "Cześć" }, "TEST").error);
    assert.ok(validateChatInput("x".repeat(501), "TEST").error);
    assert.ok(validateChatInput("Cześć", ["TEST"]).error);
});

test("validateLoginInput never returns the password", () => {
    const result = validateLoginInput({ username: "patryk", password: "secret-password" });
    assert.equal(result.error, undefined);
    assert.deepEqual(result.value, { username: "patryk" });
});

test("validateRegisterInput checks email, password length and repetition", () => {
    assert.ok(validateRegisterInput({ username: "patryk", email: "not-an-email", password: "long-password", retypePassword: "long-password" }).error);
    assert.ok(validateRegisterInput({ username: "patryk", email: "patryk@example.com", password: "short", retypePassword: "short" }).error);
    assert.ok(validateRegisterInput({ username: "patryk", email: "patryk@example.com", password: "long-password", retypePassword: "other-password" }).error);
    const result = validateRegisterInput({ username: "patryk", email: "Patryk@Example.com", password: "long-password", retypePassword: "long-password" });
    assert.equal(result.error, undefined);
    assert.deepEqual(result.value, { username: "patryk", email: "patryk@example.com" });
});
