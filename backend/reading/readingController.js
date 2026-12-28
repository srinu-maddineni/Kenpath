const pool = require("../config/db");

const slots = ["Morning", "After breakfast", "After lunch", "After dinner"];

const addReading = async (req, res) => {
    const userId = req.user?.id;
    const { reading_date, slot, value } = req.body || {};

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return res.status(401).json({ message: "Please log in again." });
    }

    if (value == null || (typeof value === "string" && !value.trim())) {
        return res.status(400).json({ message: "Please enter a glucose value." });
    }
    if (!Number.isInteger(value) || value < 40 || value > 600) {
        return res.status(400).json({
            message: "Value must be a whole number between 40 and 600 mg/dl."
        });
    }
    if (!slots.includes(slot)) {
        return res.status(400).json({ message: "Please select a valid time slot." });
    }
    if (typeof reading_date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(reading_date)) {
        return res.status(400).json({ message: "Please enter a date in YYYY-MM-DD format." });
    }

    try {
        // PostgreSQL checks the calendar date and compares it with CURRENT_DATE.
        const result = await pool.query(
            `INSERT INTO readings (user_id, reading_date, slot, value)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (user_id, reading_date, slot) DO NOTHING
             RETURNING id, user_id, to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
                       slot, value, created_at, updated_at`,
            [userId, reading_date, slot, value]
        );

        if (result.rowCount === 0) {
            const day = await pool.query(
                `SELECT COUNT(*)::int AS total FROM readings
                 WHERE user_id = $1 AND reading_date = $2`,
                [userId, reading_date]
            );
            const message = day.rows[0].total >= slots.length
                ? "You can add only 4 readings per day."
                : `You already have a reading for ${slot} on this date.`;
            return res.status(409).json({ message });
        }

        return res.status(201).json({
            message: "Reading added successfully.",
            reading: result.rows[0]
        });
    } catch (error) {
        return res.status(500).json({ message: "Unable to save the reading." });
    }
};

module.exports = { addReading };
