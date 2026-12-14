"use strict";
const bcrypt = require("bcrypt");
const { validateLoginInput } = require("../validation.js");
const { hashToken, generateToken, sessionCookieOptions, findOne, getUserKey } = require("../auth.js");

module.exports = (app, db, conn, rethinkdb) => {
    app.get("/", (req, res) => {
        res.render("html/login.html", {});
    });

    app.post("/", async (req, res) => {
        const validation = validateLoginInput(req.body);
        if (validation.error) return res.status(400).json({ error: validation.error });

        try {
            const user = await findOne(rethinkdb, conn, "Users", {
                usernameLower: validation.value.username.toLowerCase()
            });
            const passwordMatches = user ? await bcrypt.compare(req.body.password, user.passwordHash) : false;
            if (!user || !passwordMatches) {
                return res.status(401).json({ error: "Nieprawidłowa nazwa użytkownika lub hasło." });
            }
            if (!user.verified) {
                return res.status(403).json({ error: "Konto nie jest zweryfikowane. Sprawdź email z linkiem weryfikacyjnym." });
            }

            const sessionToken = generateToken();
            const insertResult = await db.insert(rethinkdb, conn, "AuthSessions", {
                tokenHash: hashToken(sessionToken),
                userId: getUserKey(user),
                createdAt: new Date(),
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            });
            if (!insertResult) return res.status(500).json({ error: "Nie udało się zalogować." });

            res.cookie("session_token", sessionToken, sessionCookieOptions());
            return res.json({ message: "Zalogowano.", username: user.username });
        } catch (error) {
            console.error("Błąd logowania:", error);
            return res.status(500).json({ error: "Nie udało się zalogować." });
        }
    });

    app.post("/logout", async (req, res) => {
        const token = req.cookies && req.cookies.session_token;
        if (token && typeof token === "string") {
            try {
                await rethinkdb.table("AuthSessions").filter({ tokenHash: hashToken(token) }).delete().run(conn);
            } catch (error) {
                console.error("Błąd wylogowania:", error);
            }
        }
        res.clearCookie("session_token", { ...sessionCookieOptions(), maxAge: undefined });
        return res.json({ message: "Wylogowano." });
    });
    return app;
};
