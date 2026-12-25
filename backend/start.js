"use strict";
const db = require("../database/databaseFunctions.js");
const rateLimit = require("express-rate-limit");

module.exports = (app, express, http, path, conn, rethinkdb) => {
    app.set("trust proxy", "loopback");
    app.use(express.urlencoded({ extended: false, limit: "16kb" }));
    app.use(express.json({ limit: "16kb" }));
    app.use(require("compression")());
    app.use(require("helmet")({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'"],
                styleSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", "data:"],
                connectSrc: ["'self'"],
                objectSrc: ["'none'"],
                baseUri: ["'self'"],
                frameAncestors: ["'none'"]
            }
        }
    }));
    app.use(require("cookie-parser")());

    const apiLimiter = rateLimit({
        windowMs: 10 * 1000,
        max: 10,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: "Zbyt wiele zapytań. Zwolnij trochę!" }
    });
    const authLimiter = rateLimit({
        windowMs: 15 * 60 * 1000,
        max: 20,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: "Zbyt wiele prób. Spróbuj ponownie za kilka minut." }
    });
    const postOnly = (limiter) => (req, res, next) => {
        if (req.method !== "POST") return next();
        return limiter(req, res, next);
    };

    app.use("/api/", apiLimiter);
    app.use("/dashboard/login", postOnly(authLimiter));
    app.use("/dashboard/register", postOnly(authLimiter));

    const server = http.createServer(app);

    app.engine(".html", require("ejs").__express);
    app.set("views", path.join(__dirname, "../api"));
    app.set("view engine", "html");

    app.get("/", (req, res) => {
        res.render("html/main.html", {});
    });

    app.get("/health", async (req, res) => {
        try {
            if (conn && typeof conn.isOpen === "function" && !conn.isOpen()) {
                throw new Error("Połączenie z bazą danych jest zamknięte.");
            }
            await Promise.race([
                rethinkdb.expr(1).run(conn),
                new Promise((resolve, reject) => setTimeout(() => reject(new Error("Baza danych nie odpowiada.")), 2000))
            ]);
            return res.json({ status: "ok", database: "ok" });
        } catch (error) {
            return res.status(503).json({ status: "error", database: "unavailable" });
        }
    });

    app.use("/api/response", require("../api/response.js")(express.Router(), db, conn, rethinkdb));
    app.use("/dashboard/register", require("../api/dashboard/register.js")(express.Router(), db, conn, rethinkdb));
    app.use("/dashboard/verify", require("../api/dashboard/verify.js")(express.Router(), db, conn, rethinkdb));
    app.use("/dashboard/login", require("../api/dashboard/login.js")(express.Router(), db, conn, rethinkdb));
    app.use("/dashboard", require("../api/dashboard/dashboard.js")(express.Router(), db, conn, rethinkdb));
    app.use("/features", require("../api/dashboard/features.js")(express.Router(), db, conn, rethinkdb));
    app.use("/docs", require("../api/dashboard/docs.js")(express.Router(), db, conn, rethinkdb));

    app.use("/images", express.static(path.join(__dirname, "../resources/images")));
    app.use("/bootstrap/css", express.static(path.join(__dirname, "../resources/bootstrap-5.3.1-dist/css")));
    app.use("/bootstrap/js", express.static(path.join(__dirname, "../resources/bootstrap-5.3.1-dist/js")));
    app.use("/jquery", express.static(path.join(__dirname, "../resources/jquery/jquery-3.7.0.min.js")));
    app.use("/css", express.static(path.join(__dirname, "../api/css")));
    app.use("/js", express.static(path.join(__dirname, "../api/js")));

    app.use((req, res) => {
        res.status(404).render("html/httpStatus/404.html", {
            err: {
                code: "Nie znaleziono strony '" + req.url + "' Strona nie istnieje lub tymczasowo nie działa :/"
            }
        });
    });

    app.use((error, req, res, next) => {
        console.error(error);
        if (res.headersSent) return next(error);
        return res.status(500).render("html/httpStatus/500.html", {
            err: {
                url: req.url,
                code: "Wystąpił wewnętrzny błąd serwera."
            }
        });
    });

    const listener = server.listen(process.env.PORT || 7070, () => {
        console.log("Panel uruchomiony na porcie " + listener.address().port);
    });
    return server;
};
