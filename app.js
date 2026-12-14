"use strict";
const rethinkdb = require("rethinkdb");
const express = require("express");
const http = require("http");
const path = require("path");
const database = require("./database/connect.js");
const { cleanupExpiredData } = require("./database/retention.js");

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const connectWithRetry = async (attempts = 5) => {
    let delay = 1000;
    for (let attempt = 1; attempt <= attempts; attempt++) {
        try {
            return await database.connect(rethinkdb);
        } catch (error) {
            if (error.code === "MISSING_DATABASE_CONFIG" || attempt === attempts) throw error;
            console.error(`Nie udało się połączyć z bazą danych (próba ${attempt}/${attempts}):`, error.message);
            await wait(delay);
            delay = Math.min(delay * 2, 30000);
        }
    }
    throw new Error("Nie udało się połączyć z bazą danych.");
};

const start = async () => {
    const conn = await connectWithRetry();
    await require("./database/ensureTables.js")(conn, rethinkdb);
    const server = require("./backend/start.js")(express(), express, http, path, conn, rethinkdb);

    const runCleanup = () => cleanupExpiredData(conn, rethinkdb).catch((error) => {
        console.error("Błąd czyszczenia przeterminowanych danych:", error);
    });
    runCleanup();
    const cleanupTimer = setInterval(runCleanup, 24 * 60 * 60 * 1000);
    cleanupTimer.unref();

    let shuttingDown = false;
    const shutdown = (signal) => {
        if (shuttingDown) return;
        shuttingDown = true;
        console.log(`Otrzymano ${signal}, zamykam serwer...`);
        clearInterval(cleanupTimer);
        const forceTimer = setTimeout(() => process.exit(1), 10000);
        forceTimer.unref();
        server.close(async () => {
            try {
                await database.close(conn);
                process.exit(0);
            } catch (error) {
                console.error("Błąd zamykania połączenia z bazą danych:", error);
                process.exit(1);
            }
        });
    };
    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
};

start().catch((error) => {
    console.error("Nie udało się uruchomić bota:", error);
    process.exit(1);
});
