"use strict";
const crypto = require("crypto");
const { solver } = require("../brain/mainFunctions.js");
const { validateChatInput } = require("./validation.js");
const { isApiKey, isGuestKey, findUserByApiKey, getUserKey } = require("./auth.js");

module.exports = (app, db, conn, rethinkdb) => {
    app.post("/", async (req, res) => {
        const validation = validateChatInput(req.body && req.body.sentence, req.body && req.body.key);
        if (validation.error) return res.status(400).json({ error: validation.error });

        try {
            const key = validation.value.key;
            let identity;
            if (!key) {
                identity = { sessionKey: `guest:${crypto.randomUUID()}`, userId: null, canTeach: false };
            } else if (isGuestKey(key)) {
                identity = { sessionKey: key, userId: null, canTeach: false };
            } else if (isApiKey(key)) {
                const user = await findUserByApiKey(key, conn, rethinkdb);
                if (!user) return res.status(403).json({ error: "Nieprawidłowy klucz API." });
                identity = { sessionKey: `user:${getUserKey(user)}`, userId: getUserKey(user), canTeach: true };
            } else {
                return res.status(403).json({ error: "Nieprawidłowy klucz API." });
            }

            const botResponse = await solver(validation.value.sentence, identity, db, conn, rethinkdb);

            await db.insert(rethinkdb, conn, "Data", {
                user_message: validation.value.sentence,
                bot_response: botResponse,
                userId: identity.userId,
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
