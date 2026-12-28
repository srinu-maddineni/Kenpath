

const pool = require("../config/db");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken")
const register = async (req, res) => {
    try {
        const { name, email, password } = req.body || {};
        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }
        const cleanName = name.trim();
        const cleanEmail = email.trim().toLowerCase();

        if (
            cleanName.length > 100 ||
            cleanEmail.length > 255 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
        ) {
            return res.status(400).json({
                message: "Invalid name or email"
            });
        }

        if (Buffer.byteLength(password, "utf8") > 72) {
            return res.status(400).json({
                message: "Password exceeds bcrypt's 72-byte limit"
            });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const query = `
            INSERT INTO users (name, email, password)
            VALUES ($1, $2, $3)
            ON CONFLICT (email) DO NOTHING
            RETURNING id, name, email, created_at
        `;
        const values = [cleanName, cleanEmail, hashedPassword];
        const result = await pool.query(query, values);

        if (result.rowCount === 0) {
            return res.status(409).json({
                message: "Email already registered"
            });
        }

        return res.status(201).json({
            message: "User registered successfully",
            user: result.rows[0]
        });
    } catch (error) {
        return res.status(500).json({ message: "Internal server error" });
    }
};



const login = async (req,res)=>{
    try{
    const {email,password} = req.body || {}

   if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }
        const cleanEmail = email.trim().toLowerCase();

    const query = `
    SELECT id, name, email, password
    FROM users
    WHERE email = $1
    `;

    const result = await pool.query(query, [cleanEmail]);

    const user = result.rows[0];


    if(!user){
        return res.status(401).json({message:'Invalid Email or Password'})
    }
    
    

    const isMatch = await bcrypt.compare(password,user.password)
    if(!isMatch){
        return res.status(401).json({message:'invalid email or Password'})
    }

    const payload = {sub:String(user.id)}
    const options = {
    algorithm: "HS256",
    expiresIn: "24h"
   };
   const token = jwt.sign(payload, process.env.JWT_SECRET, options)

    return res.status(200).json({message:"Login complete",token:token})
}
catch(error){
    return res.status(500).json({message:"Internal server error"})
}
    
}


const profile = async (req,res)=>{
    try{
    const userId =  req.user.id
    const query = `SELECT id, name, email, created_at
                    FROM users
                    WHERE id = $1`
    const value = [userId]
    const result = await pool.query(query,value)
    const user = result.rows[0]
    if(!user){
        return res.status(404).json({message: "User not found"})
    }
    return res.status(200).json({
    message: "Profile fetched successfully",
    user: user
})
}
catch(error){
    return res.status(500).json({message:"serever error"})
}
}

module.exports = {login,register,profile}