"use strict";
const tables = {
    Users: ["usernameLower", "email", "apiKeyHash", "verificationTokenHash"],
    AuthSessions: ["tokenHash", "userId", "expiresAt"],
    Sessions: ["apiKey", "updatedAt"],
    Knowledge: ["question", "ownerId"],
    Data: ["timestamp"]
};

module.exports = async (conn, rethinkdb) => {
    const existingTables = await rethinkdb.tableList().run(conn);
    for (const [tableName, indexes] of Object.entries(tables)) {
        if (!existingTables.includes(tableName)) {
            await rethinkdb.tableCreate(tableName).run(conn);
        }
        const existingIndexes = await rethinkdb.table(tableName).indexList().run(conn);
        for (const indexName of indexes) {
            if (!existingIndexes.includes(indexName)) {
                await rethinkdb.table(tableName).indexCreate(indexName).run(conn);
            }
        }
        if (indexes.length > 0) await rethinkdb.table(tableName).indexWait().run(conn);
    }
};
