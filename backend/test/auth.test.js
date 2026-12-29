const { test } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcrypt");
const { startApi } = require("../test-support/api");

const account = {
    name: "  Sam  ",
    email: "  Sam@Example.invalid  ",
    password: "test-only-password"
};

test("registration normalizes the user, hashes the password and prevents duplicate emails", async (t) => {
    const { db, request } = await startApi(t);
    const { user } = await request("POST", "/auth/register", {
        body: account, expectedStatus: 201
    });
    assert.equal(user.name, "Sam");
    assert.equal(user.email, "sam@example.invalid");
    assert.ok(!("password" in user));

    const stored = await db.query("SELECT password FROM users WHERE id = $1", [user.id]);
    assert.ok(await bcrypt.compare(account.password, stored.rows[0].password));

    await request("POST", "/auth/register", {
        body: { ...account, email: user.email }, expectedStatus: 409
    });
});

test("invalid registration and login inputs are rejected", async (t) => {
    const { request } = await startApi(t);
    for (const fields of [{ name: "  " }, { email: "invalid" }, { password: "" }, { password: "a".repeat(73) }]) {
        await request("POST", "/auth/register", {
            body: { ...account, ...fields }, expectedStatus: 400
        });
    }
    await request("POST", "/auth/login", { body: {}, expectedStatus: 400 });
});

test("only valid credentials produce a token that opens the user's profile", async (t) => {
    const { request } = await startApi(t);
    const credentials = { email: "sam@example.invalid", password: account.password };
    await request("POST", "/auth/login", { body: credentials, expectedStatus: 401 });
    const { user } = await request("POST", "/auth/register", {
        body: account, expectedStatus: 201
    });
    await request("POST", "/auth/login", {
        body: { ...credentials, password: "incorrect" }, expectedStatus: 401
    });
    const { token } = await request("POST", "/auth/login", { body: credentials });
    assert.ok(token);
    const profile = await request("GET", "/auth/profile", { token });
    assert.deepEqual(profile.user, user);
    assert.ok(!("password" in profile.user));
});

test("profile rejects missing and invalid tokens", async (t) => {
    const { request } = await startApi(t);
    await request("GET", "/auth/profile", { expectedStatus: 401 });
    await request("GET", "/auth/profile", { token: "invalid", expectedStatus: 401 });
});
