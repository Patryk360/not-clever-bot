"use strict";
const { validateRegisterInput } = require("../validation.js");

module.exports = (app) => {
    app.get("/", (req, res) => {
        res.render("html/register.html", {});
    });

    app.post("/", (req, res) => {
        const validation = validateRegisterInput(req.body);
        if (validation.error) return res.status(400).json({ error: validation.error });
        return res.status(501).json({ error: "Rejestracja nie jest jeszcze dostępna." });
    });
    return app;
};
