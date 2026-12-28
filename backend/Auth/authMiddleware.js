
const jwt = require("jsonwebtoken")


const authMiddleware = (req, res, next) => {
    try{
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
        message: "Authorization token required"
    });
}
    const array = authHeader.split(" ")

    const token = array[1]
    const result = jwt.verify(token,process.env.JWT_SECRET,{algorithms: ["HS256"]})
    req.user = {id:Number(result.sub)}
    next()
    }
    catch(error){
        return res.status(401).json({message:"401 Unauthorized"})
    }
}

module.exports = authMiddleware