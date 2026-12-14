"use strict";
const { normalizeChatText } = require("./utils");
const { invalidateKnowledgeCache, teachAnswer } = require("./knowledge");

module.exports = {
    handleCommands: async (text, originalText, session, db, conn, rethinkdb) => {
        if (!text.startsWith("!")) return null;

        if (text === "!reset") {
            session.emotion = 0;
            session.history = [];
            session.last_topic = "";
            session.memory = {};
            session.pending_question = "";
            session.last_matched = "";
            return "Formatowanie dysku... Zresetowałem swój układ logiczny. Kim jesteś?";
        }
        if (text === "!stats") {
            const count = await rethinkdb.table("Knowledge").count().run(conn);
            return `Baza wiedzy: ${count} odpowiedzi. Mój nastrój: ${session.emotion}. Moja osobowość: ${session.personality}.`;
        }
        if (text.startsWith("!ucz ")) {
            if (!session.canTeach) return "Tylko zalogowani użytkownicy z kluczem API mogą mnie uczyć.";
            const parts = originalText.substring(5).split("|");
            if (parts.length === 2) {
                const question = normalizeChatText(parts[0]);
                const answer = parts[1].trim();
                if (!question || !answer) return "Zły format! Użyj: !ucz <pytanie> | <odpowiedź>";
                try {
                    const result = await teachAnswer(question, answer, session, db, conn, rethinkdb);
                    if (result === "error") return "Wystąpił błąd podczas nauki.";
                    if (result === "duplicate") return "To już wiem! Ta odpowiedź jest już w mojej pamięci.";
                    return `Zapisałem odpowiedź! Będę jej używał w nastroju ~${session.emotion}.`;
                } catch (error) {
                    console.error("Błąd nauki:", error);
                    return "Wystąpił błąd podczas nauki.";
                }
            }
            return "Zły format! Użyj: !ucz <pytanie> | <odpowiedź>";
        }
        if (text.startsWith("!osobowość ")) {
            const newPersonality = text.split(" ")[1];
            if (["mruk", "optymista", "neutralny"].includes(newPersonality)) {
                session.personality = newPersonality;
                return `Moja osobowość to od teraz: ${newPersonality}.`;
            }
            return "Dostępne osobowości: mruk, optymista, neutralny.";
        }
        if (text === "!źle") {
            if (!session.canTeach) return "Tylko zalogowani użytkownicy z kluczem API mogą usuwać wyuczone odpowiedzi.";
            if (session.last_matched) {
                try {
                    await rethinkdb.table("Knowledge").filter({ question: session.last_matched, ownerId: session.userId }).delete().run(conn);
                    invalidateKnowledgeCache();
                    const response = `Przepraszam! Wyrzuciłem z pamięci Twoje odpowiedzi na hasło: "${session.last_matched}". Naucz mnie tego ponownie!`;
                    session.last_matched = "";
                    return response;
                } catch (error) {
                    console.error("Błąd usuwania:", error);
                    return "Błąd bazy danych.";
                }
            }
            return "Nie pamiętam, co przed chwilą powiedziałem, żeby to usunąć!";
        }
        return "Komendy: !reset, !stats, !ucz, !osobowość <typ>, !źle.";
    }
};
