"use strict";
const defaultSession = () => ({
    emotion: 0,
    last_response: "",
    history: [],
    last_topic: "",
    memory: {},
    personality: "neutralny",
    last_matched: "",
    pending_question: ""
});

module.exports = {
    getSession: async (apiKey, db, conn, rethinkdb) => {
        let session = defaultSession();
        try {
            const cursor = await rethinkdb.table("Sessions").getAll(apiKey, { index: "apiKey" }).run(conn);
            const sessions = await cursor.toArray();
            if (sessions.length > 0) {
                session = { ...defaultSession(), ...sessions[0] };
                if (!Array.isArray(session.history)) session.history = [];
                if (!session.memory || typeof session.memory !== "object") session.memory = {};
            } else {
                const insertResult = await db.insert(rethinkdb, conn, "Sessions", { apiKey, ...defaultSession(), updatedAt: new Date() });
                if (insertResult && Array.isArray(insertResult.generated_keys) && insertResult.generated_keys[0]) {
                    session.id = insertResult.generated_keys[0];
                }
            }
        } catch (error) {
            console.error("Błąd pobierania sesji:", error);
        }
        return session;
    },

    updateSession: async (session, originalText, finalResponse, conn, rethinkdb) => {
        session.history.push(originalText);
        if (session.history.length > 5) session.history.shift();
        if (!session.id) return;
        try {
            await rethinkdb.table("Sessions").get(session.id).update({
                emotion: session.emotion,
                last_response: finalResponse,
                history: session.history,
                last_topic: session.last_topic || "",
                memory: session.memory,
                personality: session.personality,
                last_matched: session.last_matched || "",
                pending_question: session.pending_question || "",
                updatedAt: new Date()
            }).run(conn);
        } catch (error) {
            console.error("Błąd aktualizacji sesji:", error);
        }
    }
};
