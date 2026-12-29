require("dotenv").config();

const pool = require("../config/db");
const bcrypt = require("bcrypt");


const seedDatabase = async () => {
    try {

        // Create demo user
        const name = "Demo User";
        const email = "demo@example.com";
        const password = "Demo@123";
        const hashedPassword = await bcrypt.hash(password, 12);
        // Insert sample readings
        const query = `
            INSERT INTO users (name, email, password)
            VALUES ($1, $2, $3)
            ON CONFLICT (email) DO NOTHING
            RETURNING id
        `;

        const result = await pool.query(query, [
            name,
            email,
            hashedPassword
        ]);

        let userId;

        if (result.rowCount > 0) {
            userId = result.rows[0].id;
        } else {
            const existingUser = await pool.query(
                "SELECT id, password FROM users WHERE email = $1",
                [email]
            );

            const user = existingUser.rows[0];

            if (!user || !(await bcrypt.compare(password, user.password))) {
                throw new Error("Demo email is already in use.");
            }

            userId = user.id;
        }
        console.log("Demo user ID:", userId);
        const readingsQuery = `
            INSERT INTO readings (user_id, reading_date, slot, value)
            VALUES
                ($1, CURRENT_DATE, 'Morning', 110),
                ($1, CURRENT_DATE, 'After breakfast', 140),
                ($1, CURRENT_DATE, 'After lunch', 160),
                ($1, CURRENT_DATE, 'After dinner', 130),

                ($1, CURRENT_DATE - 1, 'Morning', 105),
                ($1, CURRENT_DATE - 1, 'After lunch', 145),

                ($1, (CURRENT_DATE - INTERVAL '1 month')::date, 'Morning', 115),
                ($1, (CURRENT_DATE - INTERVAL '1 month')::date, 'After dinner', 135)

            ON CONFLICT (user_id, reading_date, slot) DO NOTHING
        `;
        const readingsResult = await pool.query(readingsQuery, [userId]);

        console.log("Readings inserted:", readingsResult.rowCount);
        console.log("Database seeded successfully.");


    } catch (error) {
        console.error("Seeding failed:", error.message);
        process.exitCode = 1;
    } finally {
        await pool.end();
    }
};

seedDatabase();