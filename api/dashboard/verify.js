"use strict";
const { hashToken, findOne, getUserKey } = require("../auth.js");

module.exports = (app, db, conn, rethinkdb) => {
    app.get("/", async (req, res) => {
        const token = req.query.token;
        if (!token || typeof token !== "string" || token.length > 128) {
            return res.status(400).send("Nieprawidłowy link weryfikacyjny.");
        }
        try {
            const user = await findOne(rethinkdb, conn, "Users", { verificationTokenHash: hashToken(token) });
            if (!user) return res.status(400).send("Link weryfikacyjny jest nieprawidłowy albo został już użyty.");
            if (new Date(user.verificationExpiresAt).getTime() < Date.now()) {
                return res.status(400).send("Link weryfikacyjny wygasł. Zarejestruj się ponownie.");
            }
            await rethinkdb.table("Users").get(getUserKey(user)).update({
                verified: true,
                verificationTokenHash: null,
                verificationExpiresAt: null
            }).run(conn);
            return res.redirect("/dashboard/login");
        } catch (error) {
            console.error("Błąd weryfikacji:", error);
            return res.status(500).send("Nie udało się zweryfikować konta.");
        }
    });
    return app;
};
