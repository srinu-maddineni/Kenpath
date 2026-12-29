
const pool = require("../config/db");



const getDailyReport = async (req,res)=>{
    const userId = req.user?.id
    const date = req.query.date
    try{

        const query = `
                        SELECT id, slot, value
                        FROM readings
                        WHERE user_id = $1 AND reading_date = $2
                    `;

        const result = await pool.query(query, [userId, date]);

        const readings = result.rows;

       if (readings.length === 0) {
            return res.status(200).json({
                message: "No readings found for this date.",
                readings: [],
                summary: {
                    highest: null,
                    lowest: null,
                    average: null,
                    total_readings: 0
                }
            });
        }
        const values = readings.map(reading => reading.value);
        const highest = Math.max(...values);
        const lowest = Math.min(...values);

        const sum = values.reduce((total, value) => total + value, 0);

        const average = Number((sum / values.length).toFixed(1));

        const total_readings = values.length;


        return res.status(200).json({
            message: "Daily report fetched successfully.",
            summary: {
                highest,
                lowest,
                average,
                total_readings
            },
            readings
        });

    }   
    catch (error) {
    return res.status(500).json({
        message: "Unable to fetch daily report."
    });
}
}


const getMonthlyReport = async (req,res)=>{
    const userId = req.user?.id
    const date = req.query.date

    try{
        const query = `
                    SELECT
                        MAX(value) AS highest,
                        MIN(value) AS lowest,
                        ROUND(AVG(value), 1)::float AS average,
                        COUNT(*)::int AS total_readings
                    FROM readings
                    WHERE user_id = $1
                    AND reading_date BETWEEN
                        DATE_TRUNC('month', $2::date)::date
                        AND $2::date
                    `;

        const result = await pool.query(query, [userId, date]);

        const summary = result.rows[0];

        if (summary.total_readings === 0) {
            return res.status(200).json({
                message: "No readings found for this period.",
                summary
            });
        }

        return res.status(200).json({
            message: "Month-to-date report fetched successfully.",
            summary
        });


    }
    catch (error) {
        return res.status(500).json({
            message: "Unable to fetch month-to-date report."
        })
    }
};

const getPreviousMonthReport = async (req, res) => {
    const userId = req.user.id;
    const date = req.query.date;

    try {
        const query = `
            SELECT MAX(value) AS highest,
                   MIN(value) AS lowest,
                   ROUND(AVG(value), 1)::float AS average,
                   COUNT(*)::int AS total_readings
            FROM readings
            WHERE user_id = $1
              AND reading_date >= (DATE_TRUNC('month', $2::date) - INTERVAL '1 month')::date
              AND reading_date < DATE_TRUNC('month', $2::date)::date
        `;

        const result = await pool.query(query, [userId, date]);
        const summary = result.rows[0];

        return res.status(200).json({
            message: summary.total_readings === 0
                ? "No readings found for this period."
                : "Monthly report fetched successfully.",
            summary
        });
    } catch (error) {
        return res.status(500).json({ message: "Unable to fetch monthly report." });
    }
};

module.exports = { getDailyReport, getMonthlyReport, getPreviousMonthReport };
