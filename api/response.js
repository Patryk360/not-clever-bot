"use strict";
const { solver } = require("../brain/mainFunctions.js");
const { validateChatInput } = require("./validation.js");

module.exports = (app, db, conn, rethinkdb) => {
    app.get("/", async (req, res) => {
        const validation = validateChatInput(req.query.sentence, req.query.key);
        if (validation.error) return res.status(400).json({ error: validation.error });
        if (validation.value.key !== "TEST") return res.status(403).json({ error: "Nieprawidłowy klucz API." });

        try {
            const botResponse = await solver(validation.value.sentence, validation.value.key, db, conn, rethinkdb);

            await db.insert(rethinkdb, conn, "Data", {
                user_message: validation.value.sentence,
                bot_response: botResponse,
                timestamp: new Date()
            });

            return res.json({ response: botResponse });
        } catch (error) {
            console.error("Błąd w response.js:", error);
            return res.status(500).json({ error: "Błąd bota." });
        }
    });
    return app;
};
