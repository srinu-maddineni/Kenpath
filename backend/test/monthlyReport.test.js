const { test } = require("node:test");
const assert = require("node:assert/strict");
const { startApi } = require("../test-support/api");

async function setupReports(t) {
    const { db, request, createUser } = await startApi(t);
    const owner = await createUser("owner");
    const other = await createUser("other");
    await db.query(`
        INSERT INTO readings (user_id, reading_date, slot, value) VALUES
            ($1, '2024-01-31', 'Morning', 400),
            ($1, '2024-02-01', 'Morning', 110),
            ($1, '2024-02-15', 'After lunch', 130),
            ($1, '2024-02-29', 'Morning', 160),
            ($2, '2024-02-15', 'After dinner', 500),
            ($1, '2024-03-01', 'Morning', 300),
            ($1, '2024-12-31', 'Morning', 125),
            ($1, '2025-01-01', 'Morning', 200)
    `, [owner.id, other.id]);

    return { request, token: owner.token, otherId: other.id };
}

test("month-to-date includes the first and selected days but excludes later readings", async (t) => {
    const { request, token } = await setupReports(t);
    const first = await request("GET", "/reports/month-to-date?date=2024-02-01", { token });
    assert.deepEqual(first.summary, {
        highest: 110, lowest: 110, average: 110, total_readings: 1
    });
    const middle = await request("GET", "/reports/month-to-date?date=2024-02-15", { token });
    assert.deepEqual(middle.summary, {
        highest: 130, lowest: 110, average: 120, total_readings: 2
    });
});

test("monthly report includes all of leap-year February for the signed-in user", async (t) => {
    const { request, token, otherId } = await setupReports(t);
    const path = `/reports/monthly?date=2024-03-15&user_id=${otherId}`;
    const { summary } = await request("GET", path, { token });
    assert.deepEqual(summary, {
        highest: 160, lowest: 110, average: 133.3, total_readings: 3
    });
});

test("a January monthly report covers December of the prior year", async (t) => {
    const { request, token } = await setupReports(t);
    const { summary } = await request("GET", "/reports/monthly?date=2025-01-01", { token });
    assert.deepEqual(summary, {
        highest: 125, lowest: 125, average: 125, total_readings: 1
    });
});

test("both monthly summaries handle periods without readings", async (t) => {
    const { request, token } = await setupReports(t);
    for (const period of ["month-to-date", "monthly"]) {
        const report = await request("GET", `/reports/${period}?date=2024-06-01`, { token });
        assert.equal(report.message, "No readings found for this period.");
        assert.deepEqual(report.summary, {
            highest: null, lowest: null, average: null, total_readings: 0
        });
    }
});
