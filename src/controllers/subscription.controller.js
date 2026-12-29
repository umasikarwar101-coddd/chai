import mongoose, { isValidObjectId } from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import {Subscription} from"../models/subscription.model.js"
import {Comment} from"../models/comment.model.js"
import {User} from "../models/user.model.js"
import {Video} from "../models/video.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js";


const toggleSubscription=asyncHandler(async(req,res)=>{
    const {channelId}=req.params
    const subscriberId=req.user?._id

    if(!isValidObjectId(channelId)){
        throw new ApiError(400,"Invalid channel Id");
    }
    const channel=await User.findById(channelId);
    if(!channel){
        throw new ApiError(404,"channel not found");
    }
    if(channelId==subscriberId?.toString()){
        throw new ApiError(400,"you cannot subscribe to your own channel")
    }
    const existingSubs=await Subscription.findOne({
        subscriber:subscriberId,
        channel:channelId
    })
    if(existingSubs){
        await Subscription.findByIdAndDelete(existingSubscription._id);
        return new ApiResponse(200,{isSubscribed:false},"unsubscribed successfully")
    }
    await Subscription.create({
         subscriber:subscriberId,
        channel:channelId
    })
    return res.status(200).json(
        new ApiResponse(200,{isSubscribed:true},"subscribed sucessfully")
    )
})

const getUserChannelSubscribers=asyncHandler(async(req,res)=>{
    const {channelId}=req.params
    if(!channelId){
        throw new ApiError(402,"channel does not exist")
    }

    const subscribers=await Subscription.aggregate([
        {
            $match:{
                channel:new mongoose.Types.ObjectId(channelId)
            }
        },
        {
            $lookup:{
                from:"users",
                localField:"subscriber",
                foreignField:"_id",
                as:"subscriber",
                pipeline:[
                    {
                        $project:{
                            username:1,
                            fullName:1,
                            avatar:1
                        }
                    }
                ]
            }
        },
        {
            $unwind:"$subscriber"
        },
        {
            $replaceRoot:{
                newRoot:"$subscriber"
            }
        }
    ]);

    return res.status(200).json(
        new ApiResponse(200,subscribers,"Subscribers fetched successfully")
    );
    
});

const getSubscribedChannels=asyncHandler(async(req,res)=>{
    const{subscriberId}=req.params

    if(!isValidObjectId(subscriberId)){
        throw new ApiError(402,"no user exists")
    }

    const channelSubscribed=await Subscription.aggregate([
        {
            $match:{
                subscriber:new mongoose.Types.ObjectId(subscriberId)
            }
        },
        {
            $lookup:{
                from:"users",
                localField:"channel", // channel ki details print
                foreignField:"_id",
                as:"subscribedchannel",
                pipeline:[
                    {
                        $project:{
                            username:1,
                            fullName:1,
                            avatar:1
                        }
                    }
                ]
            }
        },
        {
            $unwind:"$subscribedChannel"
        },
        {
            $replaceRoot:{
                newRoot:"$subscribedChannel"
            }
        }
    ]);

    return res.status(200).json(
        new ApiResponse(200, channelSubscribed,"channels subscribed fetched successfully")
    );


})


export{
    toggleSubscription,
    getUserChannelSubscribers,
    getSubscribedChannels
}


