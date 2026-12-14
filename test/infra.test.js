"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { getDatabaseConfig } = require("../database/config.js");
const { getRetentionConfig, getCutoffs } = require("../database/retention.js");

test("getDatabaseConfig requires RETHINKDB_HOST", () => {
    assert.throws(() => getDatabaseConfig({}), /RETHINKDB_HOST/);
});

test("getDatabaseConfig reads connection settings from env", () => {
    const config = getDatabaseConfig({
        RETHINKDB_HOST: "db.example.com",
        RETHINKDB_PORT: "28016",
        RETHINKDB_DB: "BotDb",
        RETHINKDB_USER: "bot",
        RETHINKDB_PASSWORD: "secret"
    });
    assert.deepEqual(config, {
        host: "db.example.com",
        port: 28016,
        db: "BotDb",
        timeout: 20,
        user: "bot",
        password: "secret"
    });
});

test("getDatabaseConfig falls back to legacy PASSWORD", () => {
    const config = getDatabaseConfig({ RETHINKDB_HOST: "localhost", PASSWORD: "old" });
    assert.equal(config.password, "old");
    assert.equal(config.port, 28015);
    assert.equal(config.db, "NotCleverBot");
});

test("getDatabaseConfig rejects invalid port", () => {
    assert.throws(
        () => getDatabaseConfig({ RETHINKDB_HOST: "localhost", RETHINKDB_PORT: "abc" }),
        /RETHINKDB_PORT/
    );
});

test("retention cutoffs use configured day counts", () => {
    const config = getRetentionConfig({ DATA_RETENTION_DAYS: "7", SESSION_RETENTION_DAYS: "14" });
    const now = new Date("2026-12-14T12:00:00.000Z");
    const cutoffs = getCutoffs(config, now);
    assert.equal(cutoffs.dataCutoff.toISOString(), "2026-12-07T12:00:00.000Z");
    assert.equal(cutoffs.sessionCutoff.toISOString(), "2026-11-30T12:00:00.000Z");
    assert.equal(cutoffs.now, now);
});
