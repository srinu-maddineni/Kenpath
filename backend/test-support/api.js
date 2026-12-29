const assert = require("node:assert/strict");
const { randomBytes } = require("node:crypto");
const { once } = require("node:events");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const { after } = require("node:test");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

// Each test file runs in a separate Node process with its own signing key.
process.env.JWT_SECRET = randomBytes(32).toString("hex");
const app = require("../server");
const pool = require("../config/db");
const schema = readFileSync(path.join(__dirname, "../database/schema.sql"), "utf8");
after(() => pool.end());

async function startApi(t) {
    // Keep all queries on one connection, with no access to public tables by name.
    // Closing the connection drops its temporary tables and sequences.
    const db = await pool.connect();
    t.after(() => db.release(true));
    await db.query("SET search_path TO pg_temp, pg_catalog");
    await db.query(schema);
    const query = t.mock.method(pool, "query", db.query.bind(db));

    const server = app.listen(0, "127.0.0.1");
    t.after(() => new Promise(resolve => server.close(resolve)));
    await once(server, "listening");
    const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

    async function request(method, route, { body, token, expectedStatus = 200 } = {}) {
        const headers = {};
        if (body !== undefined) headers["Content-Type"] = "application/json";
        if (token) headers.Authorization = `Bearer ${token}`;

        const response = await fetch(baseUrl + route, {
            method, headers, body: JSON.stringify(body)
        });
        const data = await response.json();
        assert.equal(response.status, expectedStatus, `${method} ${route}: ${data.message}`);
        return data;
    }

    // Readings and reports need a signed-in user independent of the login tests.
    async function createUser(name) {
        const hash = await bcrypt.hash(randomBytes(16).toString("hex"), 4);
        const result = await db.query(
            "INSERT INTO users (name, email, password) VALUES ($1, $2, $3) RETURNING id",
            [name, `${name}@example.invalid`, hash]
        );
        const id = result.rows[0].id;
        const token = jwt.sign({ sub: String(id) }, process.env.JWT_SECRET, { expiresIn: "5m" });
        return { id, token };
    }

    return { db, request, createUser, query };
}

module.exports = { startApi };
