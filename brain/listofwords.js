"use strict";
const words = require("../resources/texts/defaultWords.json");

const normalizeWord = (value) => value.toLowerCase().replace(/[.,?!]/g, "").trim();

const wordChecker = async (word) => {
    const normalized = normalizeWord(word);
    const data = words.find((entry) => normalizeWord(entry.word) === normalized);
    if (!data) return false;
    return data.count;
};

module.exports = {
    wordChecker,
    phraseEntries: words.filter((entry) => entry.word.includes(" "))
};
