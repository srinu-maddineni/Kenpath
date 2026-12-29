require("dotenv").config();

const express = require("express");
const pool = require("./config/db");
const { login, register, profile } = require("./Auth/authController");
const authMiddleware = require("./Auth/authMiddleware");
const { addReading, getReadings, updateReading, deleteReadings } = require("./reading/readingController");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());

app.get("/", (req, res) => {
    res.send("Backend is running!");
});

// reister route
app.post("/api/auth/register",register)

// Login Route
app.get("/api/auth/login",login)

// profile Route
app.get("/api/auth/profile",authMiddleware,profile)

//addReading route
app.post("/api/readings", authMiddleware, addReading);
//getReadings route
app.get("/api/readings", authMiddleware, getReadings);

//updateReading route
app.put("/api/readings/:id",authMiddleware,updateReading)

//deleteReadings route
app.delete("/api/readings/:id",authMiddleware,deleteReadings)

const startServer = async () => {
    try {
        await pool.query("SELECT 1");

        console.log("PostgreSQL connected successfully");

        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    } catch (error) {
        console.error("Database connection failed:", error.message);
        process.exit(1);
    }
};

if (require.main === module) {
    startServer();
}

module.exports = app;
