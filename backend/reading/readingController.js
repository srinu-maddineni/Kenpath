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

    const selectedDate = new Date(`${reading_date}T00:00:00`)
    const [year, month, day] = reading_date.split("-").map(Number);

    if (
        year === 0 ||
        selectedDate.getFullYear() !== year ||
        selectedDate.getMonth() + 1 !== month ||
        selectedDate.getDate() !== day
    ) {
        return res.status(400).json({
            message: "Please enter a valid calendar date."
        });
    }

    if (selectedDate > new Date()) {
        return res.status(400).json({
            message: "Date cannot be in the future."
        });
    }

    try {
        
        const query = `INSERT INTO readings (user_id, reading_date, slot, value)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (user_id, reading_date, slot) DO NOTHING
             RETURNING id, user_id, to_char(reading_date, 'YYYY-MM-DD') AS reading_date,
                       slot, value, created_at, updated_at`

        const result = await pool.query(query,[userId, reading_date, slot, value]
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

const getReadings = async (req,res)=>{
    const userId = req.user?.id
    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return res.status(401).json({ message: "Please log in again." });
    }

    try{
        const query = `SELECT id, user_id,
                      TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
                      slot, value, created_at, updated_at
               FROM readings
               WHERE user_id = $1
               ORDER BY readings.reading_date DESC, id DESC`;
        
        const readings =await pool.query(query,[userId]) 

        return res.status(200).json({message: "Data retrieved successfully",readings:readings.rows})

        
    }
    catch(error){
        return res.status(500).json({ message: "Unable to read the readings." });
    }
}

const updateReading = async (req,res)=>{
    const userId = req.user?.id

    const { reading_date, slot, value } = req.body || {};  
    const readingId = Number(req.params.id);

    if (!/^[1-9]\d*$/.test(req.params.id) || readingId > 2147483647) {
    return res.status(400).json({
        message: "Invalid reading ID."
    });
    }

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
    const selectedDate = new Date(`${reading_date}T00:00:00`)
    const [year, month, day] = reading_date.split("-").map(Number);

    if (
        year === 0 ||
        selectedDate.getFullYear() !== year ||
        selectedDate.getMonth() + 1 !== month ||
        selectedDate.getDate() !== day
    ) {
        return res.status(400).json({
            message: "Please enter a valid calendar date."
        });
    }

    if (selectedDate > new Date()) {
        return res.status(400).json({
            message: "Date cannot be in the future."
        });
    }

    try{

        const query = `UPDATE readings SET reading_date = $1,
                slot = $2,
                value = $3,
                updated_at = CURRENT_TIMESTAMP
            WHERE id = $4 AND user_id = $5
            RETURNING id, user_id,
                    TO_CHAR(reading_date, 'YYYY-MM-DD') AS reading_date,
                    slot, value, created_at, updated_at
        `;

        const values = [reading_date, slot, value, readingId, userId];

        const newReading = await pool.query(query, values);

        if (newReading.rowCount === 0) {
            return res.status(404).json({ message: "Reading not found." });
        }

        return res.status(200).json({message:"Reading updated successfully",newReading:newReading.rows[0]})


    }
    catch(error){
        if (error.code === "23505") {
        return res.status(409).json({
            message: `You already have a reading for ${slot} on this date.`
        });
    }
        return res.status(500).json({ message: "Unable to read the readings." });
    }
}


const deleteReadings = async (req,res)=>{
    const userId = req.user?.id
    const readingId = Number(req.params.id)
    
    if (!/^[1-9]\d*$/.test(req.params.id) || readingId > 2147483647) {
    return res.status(400).json({
        message: "Invalid reading ID."
    });
}

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return res.status(401).json({ message: "Please log in again." });
    }

    try{
        const query = `DELETE FROM readings
                        WHERE id = $1 AND user_id = $2 `
        const result = await pool.query(query,[readingId,userId])
        if (result.rowCount === 0) {
                return res.status(404).json({
                    message: "Reading not found."
                });
        }
        return res.status(200).json({message:'successfully Deleted the readings'})
    }
    catch(error){
        return res.status(500).json({ message: "Unable to Delete the readings." });
    }
}

module.exports = { addReading,getReadings,updateReading,deleteReadings };
