import mongoose, { isValidObjectId } from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import {User} from"../models/user.model.js"
import {Tweet} from "../models/tweet.model.js"
import { uploadOnCloudinary ,extractCloudinaryPublicId} from "../utils/cloudinary.js";


const createTweet=asyncHandler(async(req,res)=>{
    const {content}=req.body;
    if(!content?.trim()){
        throw new ApiError(400,"Tweet content is required")
    }

    const tweet=await Tweet.create({
        content:content.trim(),
        owner:req.user?._id
    })

    if(!tweet){
        throw new ApiError(500,"Something went wrong")
    }

    return res.status(201).json(
        new ApiResponse(201,tweet,"Tweet created successfully")
    );
})


const getUserTweets=asyncHandler(async(req,res)=>{
    const {userId} =req.params;

   if(!isValidObjectId(userId)){
    throw new ApiError(400,"Invalid user ID");
   }
   const user=await User.findById(userId);
   if(!user){
    throw new ApiError(404,"User not found");
   }
   const userWithTweets=await User.aggregate([{
    $match:{
        _id:new mongoose.Types.ObjectId(userId)
    }
},
{
    $lookup:{
        from:"tweets",
        localField:"_id",
        foreignField:"owner",
        as:"tweets"
    }
},
{
    $project:{
        password:0,
        refreshToken:0
    }
}
   ])
   if(!userWithTweets?.length){
    throw new ApiError(404,"User not found")
   }
   return res.status(200).json(
    new ApiResponse(
        200,
        userWithTweets[0],
        "User tweets fetched succesfully"
    )
   );
});
export {getUserTweets}

const updateTweet=asyncHandler(async(req,res)=>{
   const {content}=req.body;
   const {tweetId}=req.params;
   if(!isValidObjectId(tweetId)){
    throw new ApiError(400,"Invalid tweet Id")
   }

   if(!content?.trim()){
    throw new ApiError(400,"Tweet content does not exist")
   }
   const tweet=await Tweet.findById(tweetId);
   if(!tweet){
    throw new ApiError(404,"Tweet not found")
   }

   if(tweet.owner?.toString()!==req.user?._id.toString()){
    throw new ApiError(403,"You are not authorized to update this tweet")
   }
   const updatedTweet=await Tweet.findByIdAndUpdate(
    tweetId,
    {
        $set:{
            content:content.trim()
        }
    },
    {
        new:true
    }
   );
   return res.status(200).json(
    new ApiResponse(200,updatedTweet,"Tweet updated successfully")
   );
})

export {updateTweet};


const deleteTweet=asyncHandler(async(req,res)=>{
    const {tweetId}=req.params;
    if(!isValidObjectId(tweetId)){
        throw new ApiError("no tweet id existed")
    }

    const tweet=await Tweet.findById(tweetId)
    if(!tweet){
        throw new ApiError(400,"Invalid tweet id")
    }

    if(tweet.owner?.toString()!==req.user?._id?.toString()){
        throw new ApiError(403,"You are not authorized to delete this tweet")
    }

    const publicId=extractCloudinaryPublicId(tweet.image);
    if(publicId){
        await Cloudinary.uploader.destroy(publicId,{resource_Type:"image"})
    }

    await Tweet.findByIdAndDelete(tweetId)

    return res.status(200).json(
        new ApiResponse(200,{_id:tweetId},"tweet deleted successfully")
    );

});

export {deleteTweet,
    createTweet

};



