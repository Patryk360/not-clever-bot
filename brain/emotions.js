"use strict";
const { sentenceChecker } = require("./listofsentesences.js");
const { wordChecker, phraseEntries } = require("./listofwords.js");

module.exports = {
    solverEmotion: async (sentence) => {
        const sentenceCount = await sentenceChecker(sentence);
        if (sentenceCount !== false) return sentenceCount;

        const normalized = sentence.toLowerCase().replace(/[.,?!]/g, " ").replace(/\s+/g, " ").trim();
        let totalEmotion = 0;
        let foundWords = 0;
        let remainingText = ` ${normalized} `;

        for (const entry of phraseEntries) {
            const phrase = entry.word.toLowerCase();
            if (remainingText.includes(` ${phrase} `)) {
                totalEmotion += entry.count;
                foundWords++;
                remainingText = remainingText.replace(` ${phrase} `, " ");
            }
        }

        for (const word of remainingText.trim().split(" ").filter(Boolean)) {
            const wordCount = await wordChecker(word);
            if (wordCount !== false) {
                totalEmotion += wordCount;
                foundWords++;
            }
        }

        if (foundWords > 0) return totalEmotion / foundWords;
        return 0;
    }
};
