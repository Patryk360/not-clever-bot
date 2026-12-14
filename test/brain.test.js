"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeChatText, normalizeCityName } = require("../brain/utils.js");
const { handleMemory, updateEmotion, applyModifiers } = require("../brain/personality.js");

test("normalizeChatText removes punctuation and maps synonyms", () => {
    assert.equal(normalizeChatText("Siema, jak tam?"), "cześć jak tam");
    assert.equal(normalizeChatText("Okej, nara!"), "dobrze pa");
});

test("normalizeCityName handles known Polish city forms", () => {
    assert.equal(normalizeCityName("Warszawie"), "warszawa");
    assert.equal(normalizeCityName("Krakowie"), "kraków");
    assert.equal(normalizeCityName("Szczecinie"), "szczecin");
});

test("handleMemory stores the user name in the session", () => {
    const session = { memory: {} };
    const response = handleMemory("na imię mam tomek", session);
    assert.equal(session.memory.name, "Tomek");
    assert.match(response, /Tomek/);
});

test("updateEmotion clamps the emotion score to the session range", () => {
    const session = { emotion: 4, personality: "neutralny" };
    updateEmotion("super", session, 5);
    assert.equal(session.emotion, 5);
});

test("applyModifiers leaves commands unchanged", () => {
    const session = { emotion: 5 };
    assert.equal(applyModifiers("!stats", "Baza wiedzy: 0 odpowiedzi.", session), "Baza wiedzy: 0 odpowiedzi.");
});
