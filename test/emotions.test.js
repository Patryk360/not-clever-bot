"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { solverEmotion } = require("../brain/emotions.js");
const { handleMemory } = require("../brain/personality.js");

test("solverEmotion matches whole sentences regardless of case and punctuation", async () => {
    assert.equal(await solverEmotion("Dzień dobry!"), 1);
    assert.equal(await solverEmotion("dzień dobry"), 1);
});

test("solverEmotion matches multi-word entries inside a sentence", async () => {
    assert.equal(await solverEmotion("hej, dzień dobry wszystkim"), 1);
});

test("solverEmotion does not count substrings of other words", async () => {
    assert.equal(await solverEmotion("niedobrze"), 0);
    assert.equal(await solverEmotion("to jest super"), 5);
});

test("handleMemory does not store adjectives as names", () => {
    const session = { memory: {} };
    assert.equal(handleMemory("jestem zmęczony", session, "Jestem zmęczony"), null);
    assert.equal(session.memory.name, undefined);
});

test("handleMemory stores a capitalized name after jestem", () => {
    const session = { memory: {} };
    const response = handleMemory("jestem patryk", session, "Jestem Patryk");
    assert.equal(session.memory.name, "Patryk");
    assert.match(response, /Patryk/);
});

test("handleMemory answers name questions neutrally", () => {
    const session = { memory: { name: "Anna" } };
    assert.match(handleMemory("jak mam na imię", session, "Jak mam na imię?"), /Anna/);
});
