const { test } = require("node:test");
const assert = require("node:assert/strict");
const { startApi } = require("../test-support/api");

const sample = { reading_date: "2024-02-29", slot: "Morning", value: 110 };

test("reading routes require a signed-in user", async (t) => {
    const { request } = await startApi(t);
    await request("GET", "/readings", { expectedStatus: 401 });
    await request("POST", "/readings", { body: sample, expectedStatus: 401 });
    await request("PUT", "/readings/1", { body: sample, expectedStatus: 401 });
    await request("DELETE", "/readings/1", { expectedStatus: 401 });
});

test("create, list newest first, edit and delete readings, including the value limits", async (t) => {
    const { request, createUser } = await startApi(t);
    const { token } = await createUser("sam");
    const { reading } = await request("POST", "/readings", {
        token, body: { ...sample, value: 40 }, expectedStatus: 201
    });
    assert.equal(reading.value, 40);
    assert.equal(reading.reading_date, "2024-02-29");

    const { reading: older } = await request("POST", "/readings", {
        token, body: { ...sample, reading_date: "2024-02-28" }, expectedStatus: 201
    });
    const path = `/readings/${reading.id}`;
    const { newReading } = await request("PUT", path, {
        token, body: { ...sample, slot: "After dinner", value: 600 }
    });
    assert.equal(newReading.id, reading.id);
    assert.equal(newReading.value, 600);
    assert.equal(newReading.slot, "After dinner");
    const list = await request("GET", "/readings", { token });
    assert.deepEqual(list.readings, [newReading, older]);

    await request("DELETE", path, { token });
    await request("DELETE", path, { token, expectedStatus: 404 });
    assert.deepEqual((await request("GET", "/readings", { token })).readings, [older]);
});

test("invalid values, slots and dates cannot be created or saved as edits", async (t) => {
    const { request, createUser } = await startApi(t);
    const { token } = await createUser("sam");
    const { reading } = await request("POST", "/readings", {
        token, body: sample, expectedStatus: 201
    });
    const future = `${new Date().getFullYear() + 1}-01-01`;
    const invalid = [
        { value: undefined }, { value: " " }, { value: 39 }, { value: 601 },
        { value: 105.5 }, { value: "110" }, { slot: "Bedtime" },
        { reading_date: "2024/02/29" }, { reading_date: "2025-02-29" },
        { reading_date: future }
    ];
    for (const change of invalid) {
        const body = { ...sample, ...change };
        await request("POST", "/readings", { token, body, expectedStatus: 400 });
        await request("PUT", `/readings/${reading.id}`, { token, body, expectedStatus: 400 });
    }
    assert.deepEqual((await request("GET", "/readings", { token })).readings, [reading]);
});

test("only one reading per slot and four per day are allowed, including edits", async (t) => {
    const { request, createUser } = await startApi(t);
    const { token } = await createUser("sam");
    const { reading } = await request("POST", "/readings", {
        token, body: sample, expectedStatus: 201
    });
    const duplicate = await request("POST", "/readings", {
        token, body: sample, expectedStatus: 409
    });
    assert.match(duplicate.message, /Morning/);
    for (const slot of ["After breakfast", "After lunch", "After dinner"]) {
        await request("POST", "/readings", {
            token, body: { ...sample, slot }, expectedStatus: 201
        });
    }
    const full = await request("POST", "/readings", { token, body: sample, expectedStatus: 409 });
    assert.match(full.message, /4 readings/);
    await request("PUT", `/readings/${reading.id}`, {
        token, body: { ...sample, slot: "After lunch" }, expectedStatus: 409
    });
    const { readings } = await request("GET", "/readings", { token });
    assert.equal(readings.length, 4);
    assert.ok(readings.some(row => row.id === reading.id && row.slot === "Morning"));
});

test("another user's readings cannot be listed, edited or deleted", async (t) => {
    const { request, createUser } = await startApi(t);
    const owner = await createUser("owner");
    const other = await createUser("other");
    const { reading } = await request("POST", "/readings", {
        token: owner.token, body: { ...sample, user_id: other.id }, expectedStatus: 201
    });
    assert.equal(reading.user_id, owner.id);
    const list = await request("GET", `/readings?user_id=${owner.id}`, { token: other.token });
    assert.deepEqual(list.readings, []);
    const path = `/readings/${reading.id}`;
    await request("PUT", path, {
        token: other.token, body: { ...sample, value: 125 }, expectedStatus: 404
    });
    await request("DELETE", path, { token: other.token, expectedStatus: 404 });
    const result = await request("GET", "/readings", { token: owner.token });
    assert.deepEqual(result.readings, [reading]);
});

test("edit and delete reject invalid IDs before querying PostgreSQL", async (t) => {
    const { request, createUser, query } = await startApi(t);
    const { token } = await createUser("sam");
    for (const id of ["0", "-1", "1.5", "7e0", "0x10", "abc", "2147483648"]) {
        await request("PUT", `/readings/${id}`, { token, body: sample, expectedStatus: 400 });
        await request("DELETE", `/readings/${id}`, { token, expectedStatus: 400 });
    }
    assert.equal(query.mock.callCount(), 0);
});
