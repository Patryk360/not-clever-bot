"use strict";
const bcrypt = require("bcrypt");
const nodemailer = require("nodemailer");
const { validateRegisterInput } = require("../validation.js");
const { hashToken, generateToken, findOne } = require("../auth.js");

module.exports = (app, db, conn, rethinkdb) => {
    app.get("/", (req, res) => {
        res.render("html/register.html", {});
    });

    app.post("/", async (req, res) => {
        const validation = validateRegisterInput(req.body);
        if (validation.error) return res.status(400).json({ error: validation.error });
        if (!process.env.MAIL_USER || !process.env.MAIL_PASS) {
            return res.status(503).json({ error: "Rejestracja jest chwilowo niedostępna: brak konfiguracji poczty." });
        }

        const { username, email } = validation.value;
        const usernameLower = username.toLowerCase();

        try {
            const existingByName = await findOne(rethinkdb, conn, "Users", { usernameLower });
            const existingByEmail = await findOne(rethinkdb, conn, "Users", { email });
            if (existingByName || existingByEmail) {
                return res.status(409).json({ error: "Konto o tej nazwie lub adresie email już istnieje." });
            }

            const verificationToken = generateToken();
            const passwordHash = await bcrypt.hash(req.body.password, 12);
            const insertResult = await db.insert(rethinkdb, conn, "Users", {
                username,
                usernameLower,
                email,
                passwordHash,
                verified: false,
                verificationTokenHash: hashToken(verificationToken),
                verificationExpiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
                apiKeyHash: null,
                createdAt: new Date()
            });
            if (!insertResult) return res.status(500).json({ error: "Nie udało się utworzyć konta." });

            const appUrl = (process.env.APP_URL || `${req.protocol}://${req.get("host")}`).replace(/\/$/, "");
            const verificationUrl = `${appUrl}/dashboard/verify?token=${verificationToken}`;
            const transporter = nodemailer.createTransport({
                host: process.env.MAIL_HOST || "smtp.gmail.com",
                port: 587,
                secure: false,
                auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS }
            });
            await transporter.sendMail({
                from: process.env.MAIL_USER,
                to: email,
                subject: "Weryfikacja konta NotCleverBot",
                text: `Cześć ${username}!\n\nAby zweryfikować konto, otwórz link (ważny 24 godziny):\n${verificationUrl}\n\nJeśli to nie Ty zakładałeś konto, zignoruj tę wiadomość.`
            });

            return res.status(201).json({ message: "Konto utworzone. Sprawdź email, aby je zweryfikować." });
        } catch (error) {
            console.error("Błąd rejestracji:", error);
            return res.status(500).json({ error: "Nie udało się utworzyć konta." });
        }
    });
    return app;
};
