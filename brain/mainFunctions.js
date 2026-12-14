"use strict";
const { solverEmotion } = require("./emotions.js");
const { solverLogic } = require("./logic.js");

module.exports = {
    solver: async (sentence, identity, db, conn, rethinkdb) => {
        const textEmotionScore = await solverEmotion(sentence);
        return solverLogic(sentence, identity, textEmotionScore, db, conn, rethinkdb);
    }
};
