"use strict";
const { parsePositiveInteger } = require("./config.js");

const getRetentionConfig = (env = process.env) => ({
    dataRetentionDays: parsePositiveInteger(env.DATA_RETENTION_DAYS, 30, "DATA_RETENTION_DAYS"),
    sessionRetentionDays: parsePositiveInteger(env.SESSION_RETENTION_DAYS, 90, "SESSION_RETENTION_DAYS")
});

const getCutoffs = (config, now = new Date()) => ({
    dataCutoff: new Date(now.getTime() - config.dataRetentionDays * 24 * 60 * 60 * 1000),
    sessionCutoff: new Date(now.getTime() - config.sessionRetentionDays * 24 * 60 * 60 * 1000),
    now
});

const deleteOlderThan = async (rethinkdb, conn, tableName, fieldName, cutoff) => {
    const result = await rethinkdb.table(tableName)
        .filter((row) => row.hasFields(fieldName).and(row(fieldName).lt(cutoff)))
        .delete()
        .run(conn);
    return result.deleted || 0;
};

const cleanupExpiredData = async (conn, rethinkdb, env = process.env, now = new Date()) => {
    const cutoffs = getCutoffs(getRetentionConfig(env), now);
    const deleted = {
        data: await deleteOlderThan(rethinkdb, conn, "Data", "timestamp", cutoffs.dataCutoff),
        authSessions: await deleteOlderThan(rethinkdb, conn, "AuthSessions", "expiresAt", cutoffs.now),
        sessions: await deleteOlderThan(rethinkdb, conn, "Sessions", "updatedAt", cutoffs.sessionCutoff)
    };
    if (deleted.data || deleted.authSessions || deleted.sessions) {
        console.log("Usunięto przeterminowane dane:", deleted);
    }
    return deleted;
};

module.exports = { getRetentionConfig, getCutoffs, cleanupExpiredData };
