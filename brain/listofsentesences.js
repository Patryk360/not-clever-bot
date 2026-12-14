"use strict";
const sentences = require("../resources/texts/defaultSentesences.json");

const normalizeSentence = (value) => value.toLowerCase().replace(/[.,?!]/g, "").replace(/\s+/g, " ").trim();

const sentenceChecker = async (sentence) => {
    const normalized = normalizeSentence(sentence);
    const data = sentences.find((entry) => normalizeSentence(entry.sentesences || entry.sentence || "") === normalized);
    if (!data) return false;
    return data.count;
};

module.exports = {
    sentenceChecker,
    sentesenceChecker: sentenceChecker
};
