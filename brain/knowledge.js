"use strict";
const { normalizeChatText, matchScore } = require("./utils");
const defaultKnowledge = require("./defaultKnowledge");

let knowledgeCache = null;
let knowledgeCacheTime = 0;
const knowledgeCacheTtlMs = 30 * 1000;

const invalidateKnowledgeCache = () => {
    knowledgeCache = null;
    knowledgeCacheTime = 0;
};

const loadKnowledge = async (conn, rethinkdb) => {
    if (knowledgeCache && Date.now() - knowledgeCacheTime < knowledgeCacheTtlMs) return knowledgeCache;
    const cursor = await rethinkdb.table("Knowledge").run(conn);
    const allKnowledge = await cursor.toArray();
    knowledgeCache = allKnowledge.filter((entry) => entry && typeof entry.question === "string" && entry.question.length > 0);
    knowledgeCacheTime = Date.now();
    return knowledgeCache;
};

const teachAnswer = async (question, answer, session, db, conn, rethinkdb) => {
    const ownerId = session.userId || null;
    const existingCursor = await rethinkdb.table("Knowledge").filter({ question, answer, ownerId }).run(conn);
    const existing = await existingCursor.toArray();
    if (existing.length > 0) return "duplicate";
    const insertResult = await db.insert(rethinkdb, conn, "Knowledge", {
        question,
        answer,
        ownerId,
        learnedEmotion: session.emotion
    });
    if (!insertResult) return "error";
    invalidateKnowledgeCache();
    return "saved";
};

const pickAnswer = (text, session, entries) => {
    const questions = [...new Set(entries.map((entry) => entry.question))];
    let bestQuestion = null;
    let bestScore = 0;
    for (const question of questions) {
        const score = matchScore(text, question);
        if (score > bestScore) {
            bestScore = score;
            bestQuestion = question;
        }
    }
    if (!bestQuestion || bestScore < 0.55) return null;

    const possibleAnswers = entries
        .filter((entry) => entry.question === bestQuestion)
        .map((entry) => ({ ...entry, emotionDistance: Math.abs((entry.learnedEmotion || 0) - session.emotion) }))
        .sort((a, b) => a.emotionDistance - b.emotionDistance);
    if (possibleAnswers.length === 0) return null;

    session.last_matched = bestQuestion;
    const topCandidates = possibleAnswers.filter((entry) => entry.emotionDistance <= possibleAnswers[0].emotionDistance + 1);
    return topCandidates[Math.floor(Math.random() * topCandidates.length)].answer;
};

const isKnownQuestion = (text) => {
    if (!text) return false;
    const probe = { emotion: 0, last_matched: "" };
    return pickAnswer(text, probe, defaultKnowledge) !== null;
};

module.exports = {
    invalidateKnowledgeCache,
    teachAnswer,
    pickAnswer,
    isKnownQuestion,

    handleNaturalLearning: async (text, originalText, session, db, conn, rethinkdb) => {
        if (!session.pending_question || !session.canTeach) return null;

        if (["anuluj", "!anuluj", "nie wiem"].includes(text)) {
            session.pending_question = "";
            return "Okej, zapominam o tym pytaniu. Zmieńmy temat!";
        }

        if (originalText.includes("?") || isKnownQuestion(text)) {
            session.pending_question = "";
            return null;
        }

        const questionToLearn = normalizeChatText(session.pending_question);
        if (questionToLearn.length === 0) {
            session.pending_question = "";
            return "Zbyt krótka lub niejasna fraza, abym mógł ją zapamiętać. Zmieńmy temat.";
        }

        try {
            const result = await teachAnswer(questionToLearn, originalText, session, db, conn, rethinkdb);
            if (result === "error") return "Nie udało mi się tego zapisać. Spróbuj jeszcze raz.";
            session.pending_question = "";
            if (result === "duplicate") return "To już wiem! Ta odpowiedź jest już w mojej pamięci.";
            return `Dzięki! Zrozumiałem. Będę to mówił w nastroju na poziomie: ${session.emotion}.`;
        } catch (error) {
            console.error("Błąd zapisu wyuczonej wiedzy:", error);
            return "Nie udało mi się tego zapisać. Spróbuj jeszcze raz.";
        }
    },

    findAnswer: async (text, session, conn, rethinkdb) => {
        if (!text || text.length === 0) return null;
        try {
            const learned = await loadKnowledge(conn, rethinkdb);
            const learnedAnswer = pickAnswer(text, session, learned);
            if (learnedAnswer) return learnedAnswer;
        } catch (error) {
            console.error("Błąd bazy wiedzy:", error);
        }
        return pickAnswer(text, session, defaultKnowledge);
    }
};
