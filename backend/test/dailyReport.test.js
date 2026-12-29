const { test } = require("node:test");
const assert = require("node:assert/strict");
const { startApi } = require("../test-support/api");

test("daily report lists the user's recorded slots and averages only those readings", async (t) => {
    const { db, request, createUser } = await startApi(t);
    const owner = await createUser("owner");
    const other = await createUser("other");
    await db.query(`
        INSERT INTO readings (user_id, reading_date, slot, value) VALUES
            ($1, '2024-02-28', 'Morning', 90),
            ($1, '2024-02-29', 'Morning', 110),
            ($1, '2024-02-29', 'After lunch', 160),
            ($1, '2024-02-29', 'After dinner', 140),
            ($2, '2024-02-29', 'After breakfast', 500)
    `, [owner.id, other.id]);

    const report = await request("GET", "/reports/daily?date=2024-02-29", { token: owner.token });
    assert.deepEqual(report.summary, {
        highest: 160, lowest: 110, average: 136.7, total_readings: 3
    });
    const slots = Object.fromEntries(report.readings.map(row => [row.slot, row.value]));
    assert.equal(report.readings.length, 3);
    assert.deepEqual(slots, { Morning: 110, "After lunch": 160, "After dinner": 140 });
});

test("daily report distinguishes an empty day from a zero glucose value", async (t) => {
    const { request, createUser } = await startApi(t);
    const { token } = await createUser("sam");
    const report = await request("GET", "/reports/daily?date=2024-03-15", { token });
    assert.deepEqual(report.readings, []);
    assert.deepEqual(report.summary, {
        highest: null, lowest: null, average: null, total_readings: 0
    });
    assert.match(report.message, /no readings/i);
});

test("every report requires login and a single valid calendar date", async (t) => {
    const { request, createUser, query } = await startApi(t);
    const { token } = await createUser("sam");
    for (const period of ["daily", "month-to-date", "monthly"]) {
        const url = `/reports/${period}`;
        await request("GET", url + "?date=2024-03-15", { expectedStatus: 401 });
        for (const suffix of ["", "?date=2025-02-29", "?date=2024/03/15", "?date=2024-03-01&date=2024-03-02"]) {
            await request("GET", url + suffix, { token, expectedStatus: 400 });
        }
    }
    assert.equal(query.mock.callCount(), 0);
});
