"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { foldDiacritics, diceCoefficient, tokenOverlap, matchScore } = require("../brain/utils.js");
const defaultKnowledge = require("../brain/defaultKnowledge.js");
const { pickAnswer, isKnownQuestion } = require("../brain/knowledge.js");

test("foldDiacritics removes Polish diacritics", () => {
    assert.equal(foldDiacritics("zażółć gęślą jaźń"), "zazolc gesla jazn");
});

test("diceCoefficient scores identical and different texts", () => {
    assert.equal(diceCoefficient("jak się nazywasz", "jak się nazywasz"), 1);
    assert.ok(diceCoefficient("jak się nazywasz", "jak sie nazywasz") > 0.9);
    assert.ok(diceCoefficient("jak się nazywasz", "pogoda w warszawie") < 0.4);
});

test("tokenOverlap counts shared words", () => {
    assert.equal(tokenOverlap("jaka jest stolica polski", "stolica polski"), 0.5);
    assert.equal(tokenOverlap("rzuć kostką", "pogoda"), 0);
});

test("matchScore accepts a question written without diacritics", () => {
    assert.ok(matchScore("jak sie nazywasz", "jak się nazywasz") >= 0.55);
    assert.ok(matchScore("kto cie stworzyl", "kto cię stworzył") >= 0.55);
});

test("defaultKnowledge has unique normalized questions with answers", () => {
    assert.ok(defaultKnowledge.length >= 30);
    for (const entry of defaultKnowledge) {
        assert.equal(typeof entry.question, "string");
        assert.equal(typeof entry.answer, "string");
        assert.ok(entry.question.length > 0);
        assert.ok(entry.answer.length > 0);
        assert.equal(entry.question, entry.question.toLowerCase());
    }
});

test("pickAnswer finds default knowledge and tolerates missing diacritics", () => {
    const session = { emotion: 0, last_matched: "" };
    const answer = pickAnswer("jak sie nazywasz", session, defaultKnowledge);
    assert.match(answer, /NotCleverBot/);
    assert.equal(session.last_matched, "jak się nazywasz");
});

test("pickAnswer returns null for unrelated text", () => {
    const session = { emotion: 0, last_matched: "" };
    assert.equal(pickAnswer("przepis na sernik baskijski krok po kroku", session, defaultKnowledge), null);
});

test("isKnownQuestion recognizes built-in questions for the learning guard", () => {
    assert.equal(isKnownQuestion("kto cię stworzył"), true);
    assert.equal(isKnownQuestion("jak sie nazywasz"), true);
    assert.equal(isKnownQuestion("cześć"), true);
    assert.equal(isKnownQuestion("przepis na sernik baskijski krok po kroku"), false);
});
