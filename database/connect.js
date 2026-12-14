"use strict";
require("dotenv").config({ quiet: true });
const { getDatabaseConfig } = require("./config.js");

const closingConnections = new WeakSet();
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const scheduleReconnect = (connection) => {
    if (closingConnections.has(connection) || connection.reconnecting) return;
    connection.reconnecting = true;
    (async () => {
        let delay = 1000;
        while (!closingConnections.has(connection)) {
            try {
                await wait(delay);
                await connection.reconnect();
                console.log("Połączono ponownie z bazą danych.");
                break;
            } catch (error) {
                console.error("Nie udało się połączyć ponownie z bazą danych:", error.message);
                delay = Math.min(delay * 2, 30000);
            }
        }
        connection.reconnecting = false;
    })();
};

module.exports = {
    connect: async (rethinkdb) => {
        const connection = await rethinkdb.connect(getDatabaseConfig());
        connection.on("error", (error) => {
            console.error("Błąd połączenia z bazą danych:", error.message);
        });
        connection.on("close", () => {
            if (!closingConnections.has(connection)) {
                console.error("Połączenie z bazą danych zostało zamknięte.");
                scheduleReconnect(connection);
            }
        });
        return connection;
    },
    close: async (connection) => {
        if (!connection) return;
        closingConnections.add(connection);
        await connection.close();
    }
};
