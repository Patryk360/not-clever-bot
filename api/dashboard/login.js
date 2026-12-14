"use strict";
const { validateLoginInput } = require("../validation.js");

module.exports = (app) => {
    app.get("/", (req, res) => {
        res.render("html/login.html", {});
    });

    app.post("/", (req, res) => {
        const validation = validateLoginInput(req.body);
        if (validation.error) return res.status(400).json({ error: validation.error });
        return res.status(501).json({ error: "Logowanie nie jest jeszcze dostępne." });
    });
    return app;
};
