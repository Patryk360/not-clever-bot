"use strict";
const { hashToken, generateApiKey, getAuthUser } = require("../auth.js");

module.exports = (app, db, conn, rethinkdb) => {
    app.get("/", async (req, res) => {
        try {
            const user = await getAuthUser(req, conn, rethinkdb);
            if (!user) return res.redirect("/dashboard/login");
            return res.render("html/dashboard.html", { username: user.username, hasApiKey: Boolean(user.apiKeyHash) });
        } catch (error) {
            console.error("Błąd dashboardu:", error);
            return res.status(500).send("Nie udało się otworzyć dashboardu.");
        }
    });

    app.get("/session", async (req, res) => {
        try {
            const user = await getAuthUser(req, conn, rethinkdb);
            if (!user) return res.json({ loggedIn: false });
            return res.json({ loggedIn: true, username: user.username });
        } catch (error) {
            return res.json({ loggedIn: false });
        }
    });

    app.post("/api-key", async (req, res) => {
        try {
            const user = await getAuthUser(req, conn, rethinkdb);
            if (!user) return res.status(401).json({ error: "Zaloguj się, aby wygenerować klucz API." });
            const apiKey = generateApiKey();
            await rethinkdb.table("Users").get(user.id).update({ apiKeyHash: hashToken(apiKey) }).run(conn);
            return res.json({ apiKey });
        } catch (error) {
            console.error("Błąd generowania klucza API:", error);
            return res.status(500).json({ error: "Nie udało się wygenerować klucza API." });
        }
    });
    return app;
};
