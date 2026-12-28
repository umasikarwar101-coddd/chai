import mongoose,{Schema} from "mongoose";
import jwt from "jsonwebtoken"
import bcrypt from "bcrypt"


const userSchema=new Schema({
username:{
    type:String,
    required:true,
    unique:true,
    lowercase:true,
    trim:true,
    index:true // searching mae aajaye 
},
email:{
    type:String,
    required:true,
    unique:true,
    lowercase:true,
    trim:true,
},
fullName:{
    type:String,
    required:true,
    trim:true,
    index:true,
},
avatar:{
    type:String,//cloudinary url
    required:true
},
coverImage:{
    type:String,//cloudinary url
},
watchHistory:[
    {
        type:Schema.Types.ObjectId, // videos ki id hongi na issme saari
        ref:"Video"
    }
],
password:{
    type:String,
    required:[true,'password is required']
},

refreshToken:{
    type:String
}

},{timestamps:true})
 
//HOOKS
userSchema.pre("save",async function () {
    if(!this.isModified("password")) return 
    this.password=await bcrypt.hash(this.password,10)  // await aayega isme password lgne metime lagega
    // 10 is no. of round
})  // dont use arrow function in this
userSchema.methods.isPasswordCorrect=async function (password){
   return await bcrypt.compare(password,this.password)// password and increapted in dbms
}

userSchema.methods.generateAccessToken=function(){
 return jwt.sign({
        _id:this._id,
        email:this.email,
        username:this.username,
        fullName:this.fullName
    },
process.env.ACCESS_TOKEN_SECRET,
{
    expiresIn:process.env.ACCESS_TOKEN_EXPIRY
}
)

}
userSchema.methods.generateRefreshToken=function(){
    return jwt.sign({
        _id:this._id,
    },
process.env.REFRESH_TOKEN_SECRET,
{
    expiresIn:process.env.REFRESH_TOKEN_EXPIRY
}
)

}
export const User=mongoose.model("User",userSchema)