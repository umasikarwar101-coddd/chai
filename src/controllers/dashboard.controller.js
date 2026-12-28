import mongoose, { isValidObjectId } from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import {Subscription} from"../models/subscription.model.js"
import {Comment} from"../models/comment.model.js"
import {Video} from "../models/video.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js";


const getChannelStats=asyncHandler(async(req,res)=>{
  const userId=req.user?._id;

  if(!userId){
    throw new ApiError(401,"unauthorized access")
  }
  const userObjectId=new mongoose.Types.ObjectId(userId)
  
  const [totalSubscribers,videoStats]=await Promise.all([
    Subscription.countDocuments({channel:userObjectId}),
    Video.aggregate([
    {
        $match:{
            owner:new mongoose.Types.ObjectId(userId),
        }
    },
    {
        $lookup:{
            from:"likes",
            localField:"_id",
            foreignField:"video",
            as:"likes"
        }
    },
    {
        $group:{
            _id:null,
            totalVideos:{$sum:1},
            totalViews:{$sum:{$ifNull:["$views",0]}},
            totalLikes:{$sum:{$size:"$likes"}}
        }

    }

  ])

])
const stats={
    totalSubscribers,
    totalVideos:videoStats[0]?.totalVideos||0,
    totalViews:videoStats[0]?.totalViews||0,
    totalLikes:videoStats[0]?.totalLikes||0
}

return res.status(200).json(
    new ApiResponse(200,stats,"channel stats fetched successfully")
)

})

const getChannelVideos=asyncHandler(async(req,res)=>{
const channelId=req.params.channelId||req.user?._id
if(!channelId||!isValidObjectId(channelId)){
    throw new ApiError(400,"valid channel id is required")
}
const video=await Video.find({
    owner:new mongoose.TypesObjectId(channelId)}).sort({createdAt:-1
})

return res.status(200).json(
    new ApiResponse(200,video,"channel videos fetched sucessfully")
)
})

export{
    getChannelStats,
    getChannelVideos
}