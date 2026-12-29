const validateReport = (req, res, next) => {

    const userId = req.user?.id;
    const date = req.query.date;

    if (!Number.isSafeInteger(userId) || userId <= 0) {
        return res.status(401).json({
            message: "Please log in again."
        });
    }

    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return res.status(400).json({
            message: "Please enter a date in YYYY-MM-DD format."
        });
    }

    const selectedDate = new Date(`${date}T00:00:00`);
    const [year, month, day] = date.split("-").map(Number);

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

    next();
};

module.exports = validateReport;