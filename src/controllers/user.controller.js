import mongoose from "mongoose" ;
import {asyncHandler} from "../utils/asyncHandler.js";
// to use aggregatepipelines
import {ApiError}  from "../utils/ApiError.js"
import {User} from "../models/user.model.js"
import {uploadOnCloudinary} from"../utils/cloudinary.js"
import { ApiResponse } from "../utils/ApiResponse.js";
import jwt from "jsonwebtoken"
const generateAccessAndRefreshTokens=async(userId)=>{ // common method bn gya
    try{
const user=await User.findById(userId) 
const accessToken=user.generateAccessToken() // yeh toh hum user ko de denge directly
const refreshToken=user.generateRefreshToken() // but yeh hum apne database mae save krke rakhenge takki bar bar password na puchna pade user se

user.refreshToken=refreshToken
await user.save({validateBeforeSave:false}) // jabh bhi save krwate hae na toh saare mongoose ke functions kickin ho jate hae jesse password wagera but password toh yha hae hi nhi toh in taht case
   
return {accessToken, refreshToken}
}catch(error){
    console.log("REAL ERROR",error)
        throw new ApiError(500, "Something went wrong while generating")
    }
}
// neechewale curd operations mae bhi aate han
const registerUser=asyncHandler(async(req,res)=>{
    //get user details from frontend
    //validation - not empty
    // check if user already exist:username,email
    //check for images,check for avatar
    // upload them to cloudinary  ,avatar
    //create user object -create entry in db
    // remove password and refresh token field from response
    // check for user creation
    // return res

    const{fullName,email,username,password}=req.body 
    console.log("email:",email);

    // if(fullName===""){
    //     throw new ApiError(400,"fullname is required")
    // }
    // else{ ese bahut time lagega

    
     // validation
    if(
        [fullName,email,username,password].some((field)=>field?.trim()=="")

    ){
        throw new ApiError(400,"All fields  are required")
    }

    // checking the existance
     
    const existedUser= await User.findOne({
        $or: [{ username },{ email }]
    })

    if(existedUser){
        throw new ApiError(409,"User with email or username already exist")
    }

      console.log(req.files)

  const avatarLocalPath=req.files?.avatar[0]?.path ; // multer se avatarka woh liya hae humnae 
//   const coverImageLocalPath=req.files?.coverImage[0]?.path;
    let coverImageLocalPath;
    if(req.files && Array.isArray(req.files.coverImage) && req.files.coverImage.length>0){
        coverImageLocalPath=req.files.coverImage[0].path
    }
 // apko request.files ko bhi print krwaker dekhna padega
  if(!avatarLocalPath){
     throw new ApiError(400,"Avatar file is required")
  }

  const avatar=await uploadOnCloudinary(avatarLocalPath)
  const coverImage=await uploadOnCloudinary(coverImageLocalPath)

  if(!avatar){
    throw new Error("Avatar upload failed")
  }

  const user =await User.create({
    fullName,
    avatar:avatar.url,
    coverImage:coverImage.url || "",  // yha cover image ka dekhna padega  na hae ki nhi hae yhaper
    email,
    password,
    username:username.toLowerCase()
})

//mongo db har ek entry ke sath me apke srath mongodbek entry provide krti hae use that 
const createdUser=await User.findById(user._id).select(
    "-password -refreshToken"  //yeh do fieldusmenhi aayengi
)
if(!createdUser){
    throw new ApiError(500,"Something went wrong while registering the user ")
}

return res.status(201).json(
    new ApiResponse(200,createdUser, "User registered successfully")
    
)

})
const loginUser=asyncHandler(async(req,res)=>{
// req body -> data
// username or email
// find the useer
// password check
//acess and refresh token
//send cookie(secure)
// response bhejh doh

const{email,username,password}=req.body
if(!username&&!email){ //yha per agar apko dono chaiyeh toh woh bhi aap likh skte ho yah epr
    throw new ApiError(400,"username or password is required")

}

const user= await  User.findOne({
    $or:[{username},{email}]
})
if(!user){
    throw new ApiError(404,"User does not exist")
}

const isPasswordValid=await user.isPasswordCorrect(password);

if(!isPasswordValid){
    throw new ApiError(401, "Invalid user credentials")
}

// access AND refresh  separate method me dal doh isko
const {accessToken,refreshToken}=await generateAccessAndRefreshTokens(user._id)

// abh apke pass joh reference and refresh token joh appne diye the woh apne phle refresence liya user ka uske baad end me liye but refrence wale user mae nhi aaye na
// aap ya toh database ko call kr lijiye dobara 
const loggedInUser=await User.findById(user._id).select("-password -refreshToken")

const options={  // only server se modifiable hongi
    httpOnly:true,
    secure:true,
}

return res
.status(200)
.cookie("accessToken",accessToken,options)// 200 ke sara kam aache se ho gya hae
.cookie("refreshToken",refreshToken,options)
.json(
    new ApiResponse(
        200,
        {
            user:loggedInUser, accessToken, refreshToken
            // abh jabh humnae yeh cookies mae already send kr diye the toh yeh tokens hum yha kyu resend kr rhe hae
            // ho skta hae woh mobile application me use kr rha ho wha cookies set nhi honge
        },
        "User Logged In Successfully"
    )
)})
// cookies mae bhejh doh 
 // humnae find one krke sub lae liya 
 // user ko kya kya bhejhna hae  jesse password nhi dena hae 
 // also apke pass
const logoutUser=asyncHandler(async(req,res)=>{
 // logout ke liye usee id toh chaiyeh hogi na ki iss user ko logout kr doh haena 
// jesse pichle mae humnae cookie add kiya toh req and res mae humnae cookie add kiya 
 await User.findByIdAndUpdate(
    req.user._id,
    {
        //   $set:{ //update kya krna hae bhai
        //     refreshToken:undefined
        //   }
        $unset:{
            refreshToken:1// thisremoves the field from document
        }
    },
    {
        new:true
    }
 )

  const options={
    httpOnly:true,
    secure:true,
  }
  return res
  .status(200)
  .clearCookie("accessToken",options)
  .clearCookie("refreshToken",options)
  .json(new ApiResponse(200,{},"User logged Out"))
})
const refreshAccessToken=asyncHandler(async(req,res)=>{
   try {
     const incomingRefreshToken= req.cookies.refreshToken||req.body.refreshToken //mobile app ke liye
     
    if(!incomingRefreshToken){
     throw new  ApiError(401,"unauthorized request ")
    }
 
    //verify kr lo
    const decodedToken=jwt.verify(
     incomingRefreshToken,
     process.env.REFRESH_TOKEN_SECRET
    )
    
   const user= await User.findById(decodedToken?._id)
 
   if(!user){
     throw new ApiError(401,"invalid refresh token")
   }
 
  // match krwado
  if(incomingRefreshToken!==user?.refreshToken){
     throw new ApiError(401,"Invalid refresh token")
  }
 
  const options={
     httpOnly:true,
     secure:true
  }
 
  const {accessToken,newRefreshToken}=await generateAccessAndRefreshTokens(user._id)
  
  return res
  .status(200)
  .cookie("accessToken",accessToken,options)
  .cookie("refreshToken",newRefreshToken,options)
  .json(
     new ApiResponse(
         200,
         {accessToken,refreshToken:newRefreshToken},
         "Access token refreshed"
     )
  )
   } catch (error) {
    throw new ApiError(401,error?.message||"Invalid refresh token")
   }
})
const changeCurrentPassword=asyncHandler(async(req,res)=>{
     // yha per ek checking ho skti hae newpassword and confirmed password or in place of confirmed password we can haveis old password and new password
     const{oldPassword , newPassword}=req.body
     // subse phle user chaiyeh hoga na tabhi uske andar field me jaker password varify krwa paunga
     // agar woh password change krwa pa rha hae that means logged in toh hae
     const user=await User.findById(req.user?._id)
     console.log("oldPassword:",oldPassword,"dbPassword",user?.password)
     const isPasswordCorrect=await user.isPasswordCorrect(oldPassword)
     

     if(!isPasswordCorrect){
        throw new ApiError(400,"Invalid old password")
     }

     user.password=newPassword
     await user.save({validateBeforeSave:false})
     
     return res
     .status(200)
     .json(new ApiResponse(200,{},"Password changed sucessfully"))
})
const getCurrentUser=asyncHandler(async(req,res)=>{
    return res
    .status(200)
    .json(new ApiResponse(
        200,
        req.user,
        "current user fetched successfully"
    )) // req mae pura ka pura user hi inject kr diya tha humnae
})
const updateAccountDetails=asyncHandler(async(req,res)=>{
    const {fullName,email}=req.body
    // file update wagera alag rakhna 
    if(!fullName||!email){
        throw new ApiError(400,"All fields are required")
    }

   const user= await User.findByIdAndUpdate(
        req.user?._id,
        { // mongodb operator
            $set:{
                fullName,
                email:email
            }

        },
        {new:true} // update hone ke baad joh information hae woh return ho rhi hae 
    ).select("-password")

    return res
    .status(200)
    .json(new ApiResponse(200,user,"Account details updated successfully"))
})
const updateUserAvatar=asyncHandler(async(req,res)=>{
    const avatarLocalPath=req.file?.path
    if(!avatarLocalPath){
        throw new ApiError(400,"Avatar file is missing")
    }  
    // todo: delete old image -assignment
    const avatar= await uploadOnCloudinary(avatarLocalPath)

    if(!avatar.url){
        throw new ApiError(400,"Error while uploading on avatar")
    }

    // abh update krne mae javascript ka use hae pura isme
    const user =await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                avatar:avatar.url
            }
        },
        {new:true}
    ).select("-password")

    return res
    .status(200)
    .json(
        new ApiResponse(200,user,"Avatar updated successfully")
    )
})
// files kesse update krte han woh seekhna hae// error throw text badhiya kiya kare taaki debug ke time aap direct usper hi aapaye
const updateUserCoverImage=asyncHandler(async(req,res)=>{
    const coverImageLocalPath=req.file?.path
    if(!coverImageLocalPath){
        throw new ApiError(400,"Cover image is missing")
    }  
    const coverImage= await uploadOnCloudinary(coverImageLocalPath)

    if(!coverImage.url){
        throw new ApiError(400,"Error while uploading on coverImage")
    }

    // abh update krne mae javascript ka use hae pura isme
   const user= await User.findByIdAndUpdate(
        req.user?._id,
        {
            $set:{
                coverImage:coverImage.url
            }
        },
        {new:true}
    ).select("-password")

    return res
    .status(200)
    .json(
        new ApiResponse(200,user,"Cover Image updated successfully")
    )
})
const getUserChannelProfile=asyncHandler(async(req,res)=>{
    const {username}=req.params
    if(!username?.trim()){
        throw new ApiError(400,"username is missing")
    }
    //  User.find ({username})
    const channel=await User.aggregate([ //pipelines se apke pass return hoker joh aate han woh array aate han
         {
            $match:{
                username:username?.toLowerCase()
            }
         }, // abh ek document haeabh uske basis per lookup krnahae
   
          {
            $lookup:{
                from:"subscriptions", //saari lower terms mae and plural mae
                localField:"_id",
                foreignField:"channel",
                as:"subscribers"  //remaining data ajayega iske andar
            }  }, 
            {
                $lookup:{
                 from:"subscriptions", //saari lower terms mae and plural mae
                localField:"_id",
                foreignField:"subscriber",
                as:"subscribedTo"
                }
            },
            {
                $addFields:{
                    subscribersCount:{
                        $size:"$subscribers" // agarapko saare documents count krne hae toh
                    },
                    channelSubscribedToCount:{
                        $size:"$subscribedTo"
                    },
                    isSubscribed:{
                        $cond:{
                            if:{$in:[req.user?._id,"$subscribers.subscriber"]},
                            then:true,
                            else:false
                        }
                    }

                }
            },
            {
                $project:{
                    fullName:1,
                    username:1,
                    subscribersCount:1,
                    channelSubscribedToCount:1,
                    isSubscribed:1,
                    avatar:1,
                    coverImage:1,
                    email:1,
                }
            }
          
        ])

    if(!channel?.length){
        throw new ApiError(404,"channel does not exists")
    }
   
    return res
    .status(200)
    .json(
        new ApiResponse(200,channel[0],"User channel fetched successfully") // id
    )
})  //actual value joh milti haewoh milti hae string milti hae  // mongoose uss string ko convert krte han

const getWatchHistory=asyncHandler(async(req,res)=>{
    const user=await User.aggregate([
        {
            $match:{
                _id:new mongoose.Types.ObjectId(req.user._id)   //req.user._id
            } 
        },
        {
            $lookup:{
                from:"videos", // plular we are using because database mae waese save hota hae
                localField:"watchHistory",
                foreignField:"_id",
                as:"watchHistory",
                pipeline:[
                    {
                       $lookup:{
                         from:"users",
                         localField:"owner",
                         foreignField:"_id",
                         as:"owner",  // yha per hum andar hi pipeline bana rhe han 
                         pipeline:[
                            {
                                $project:{
                                    fullName:1,
                                    username:1,
                                    avatar:1
            
                                }
                            }
                         ]
                       } 
                    },
                    // lookup kr liya sub lookup kr liya abh yeh joh sara ka sara data joh hae woh owner kae field mae hae
                    // woh array aaya hae toh uss data structure ko mae sudharna chahta hu
                    {
                     $addFields:{
                        owner:{
                            $first:"$owner"  // abh field mae se nikalnae ke liye dollar

                        }
                     }
                    }
                ] // array mae se first value nikalna padega

            }
        }

    ])
 return res
 .status(200)
 .json(
    new ApiResponse(
        200,
        user[0].watchHistory,
        "watch history fetched successfully"
    )
 )

})
 export{
    loginUser,
    registerUser,
    logoutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    updateAccountDetails,
    updateUserAvatar,
    updateUserCoverImage,
    getUserChannelProfile,
    getWatchHistory
}

