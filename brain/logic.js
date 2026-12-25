"use strict";
const { normalizeChatText } = require("./utils");
const { getSession, updateSession } = require("./databaseHelper");
const { handleCommands } = require("./commandsHandler");
const { handleMemory, updateEmotion, applyModifiers } = require("./personality");
const { handleTime, handleWeather, handleMath, handleWikipedia, handleWikipediaQuestion, handleMinigames } = require("./features");
const { handleNaturalLearning, findAnswer } = require("./knowledge");

module.exports = {
    solverLogic: async (sentence, identity, textEmotionScore, db, conn, rethinkdb) => {
        const rawText = sentence.toLowerCase().trim();
        const text = normalizeChatText(rawText);
        const originalText = sentence.trim();

        const session = await getSession(identity.sessionKey, db, conn, rethinkdb);
        session.userId = identity.userId || null;
        session.canTeach = Boolean(identity.canTeach);
        let rawAnswer = null;

        rawAnswer = await handleCommands(rawText, originalText, session, db, conn, rethinkdb);
        if (!rawAnswer) rawAnswer = await handleNaturalLearning(text, originalText, session, db, conn, rethinkdb);
        if (!rawAnswer) rawAnswer = handleMemory(rawText, session, originalText);

        if (!rawAnswer) updateEmotion(text, session, textEmotionScore);

        if (!rawAnswer) rawAnswer = handleMinigames(text, session);
        if (!rawAnswer) rawAnswer = handleTime(text);
        if (!rawAnswer) rawAnswer = await handleWeather(rawText);
        if (!rawAnswer) rawAnswer = handleMath(rawText);
        if (!rawAnswer) rawAnswer = await findAnswer(text, session, conn, rethinkdb);
        if (!rawAnswer) rawAnswer = await handleWikipedia(originalText, session);
        if (!rawAnswer) rawAnswer = await handleWikipediaQuestion(originalText, session);

        if (!rawAnswer) {
            session.last_matched = "";
            if (session.canTeach) {
                rawAnswer = `Nie wiem jak odpowiedzieć na: "${originalText}". Co mam na to mówić?`;
                session.pending_question = originalText;
            } else {
                rawAnswer = `Nie wiem jak odpowiedzieć na: "${originalText}". Zaloguj się i użyj swojego klucza API, aby mnie tego nauczyć.`;
                session.pending_question = "";
            }
        }

        const finalResponse = applyModifiers(rawText, rawAnswer, session);
        await updateSession(session, originalText, finalResponse, conn, rethinkdb);

        return finalResponse;
    }
};
