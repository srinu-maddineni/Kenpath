

const bcrypt = require('bcrypt');

const register = async (req,res)=>{
    const {name,email,password} = req.body
    if(!name || !email || !password){
        return res.status(400).json({message:'missing information to process the register'})
    }
    
    const hasedPassword = await bcrypt.hash(password,12)



    
}

const login = async (req,res)=>{
    const {email,password} = req.body

    if(!email || !password){
        return res.status(400).json({message:'missing information to process the login'})
    }

    const user = None

    if(!user){
        return res.status(401).json({message:'User does not exits'})
    }
    
    const pass = user.password

    const isMatch = await bcrypt.compare(password,pass)
    if(!isMatch){
        res.status(400).json({message:'Wrong Password'})
    }
    
}
