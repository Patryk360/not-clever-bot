"use strict";
const crypto = require("crypto");

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");
const generateToken = () => crypto.randomBytes(32).toString("hex");
const generateApiKey = () => `ncb_${crypto.randomBytes(24).toString("hex")}`;
const isApiKey = (value) => typeof value === "string" && /^ncb_[a-f0-9]{48}$/.test(value);
const isGuestKey = (value) => typeof value === "string" && /^guest:[a-f0-9-]{36}$/.test(value);
const getUserKey = (user) => (user ? user.id ?? user.name ?? null : null);

const sessionCookieOptions = () => ({
    httpOnly: true,
    sameSite: "lax",
    secure: Boolean(process.env.APP_URL && process.env.APP_URL.startsWith("https://")),
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/"
});

const findOne = async (rethinkdb, conn, tableName, filter) => {
    const cursor = await rethinkdb.table(tableName).filter(filter).limit(1).run(conn);
    const rows = await cursor.toArray();
    return rows[0] || null;
};

const getAuthUser = async (req, conn, rethinkdb) => {
    const token = req.cookies && req.cookies.session_token;
    if (!token || typeof token !== "string") return null;
    const authSession = await findOne(rethinkdb, conn, "AuthSessions", { tokenHash: hashToken(token) });
    if (!authSession || new Date(authSession.expiresAt).getTime() < Date.now()) return null;
    const user = await rethinkdb.table("Users").get(authSession.userId).run(conn);
    if (!user || !user.verified) return null;
    user.id = getUserKey(user);
    return user;
};

const findUserByApiKey = async (apiKey, conn, rethinkdb) => {
    if (!isApiKey(apiKey)) return null;
    const user = await findOne(rethinkdb, conn, "Users", { apiKeyHash: hashToken(apiKey) });
    if (!user || !user.verified) return null;
    user.id = getUserKey(user);
    return user;
};

module.exports = {
    hashToken,
    generateToken,
    generateApiKey,
    isApiKey,
    isGuestKey,
    getUserKey,
    sessionCookieOptions,
    findOne,
    getAuthUser,
    findUserByApiKey
};
