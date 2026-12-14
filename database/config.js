"use strict";

const parsePositiveInteger = (value, fallback, name) => {
    if (value === undefined || value === "") return fallback;
    const parsed = Number(value);
    if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new Error(`${name} musi być dodatnią liczbą całkowitą.`);
    }
    return parsed;
};

const getDatabaseConfig = (env = process.env) => {
    const host = env.RETHINKDB_HOST;
    if (!host) {
        const error = new Error("Brak RETHINKDB_HOST w zmiennych środowiskowych.");
        error.code = "MISSING_DATABASE_CONFIG";
        throw error;
    }
    const config = {
        host,
        port: parsePositiveInteger(env.RETHINKDB_PORT, 28015, "RETHINKDB_PORT"),
        db: env.RETHINKDB_DB || "NotCleverBot",
        timeout: parsePositiveInteger(env.RETHINKDB_TIMEOUT, 20, "RETHINKDB_TIMEOUT")
    };
    if (env.RETHINKDB_USER) config.user = env.RETHINKDB_USER;
    const password = env.RETHINKDB_PASSWORD || env.PASSWORD;
    if (password) config.password = password;
    if (env.RETHINKDB_TLS === "true") {
        config.ssl = env.RETHINKDB_CA_FILE
            ? { ca: require("fs").readFileSync(env.RETHINKDB_CA_FILE) }
            : {};
    }
    return config;
};

module.exports = { getDatabaseConfig, parsePositiveInteger };
