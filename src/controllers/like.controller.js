import mongoose, { isValidObjectId } from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import {Like} from"../models/like.model.js"
import {Comment} from"../models/comment.model.js"

import {Video} from "../models/video.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js";


const toggledVideoLike=asyncHandler(async(req,res)=>{
    const{videoId}=req.params
    const userId=req.user?._id;
    if(!isValidObjectId(videoId)){
        throw new ApiError("video u want to toogle didnt exist")
    }
   const video=await Video.findById(videoId)

    if(!video){
        throw new ApiError("Video did not exist")
    }

    const existingLike=await Like.findOne({
        video:videoId,
        likedBy:userId
    });

    if(existingLike){
     await Like.findByIdAndDelete(existingLike._id);
     return res.status(200).json(new ApiResponse(200,{isLiked:false},"Video unliked successfully"))
    }

    await Like.create({
        video:videoId,
        likedBy:userId
    })

    return res.status(200).json(
        new ApiResponse(200,{isLiked:true},"video liked successfully")
    )
});

const toggledCommentLike = asyncHandler(async(req,res)=>{

     const{commentId}=req.params
    const userId=req.user?._id;
    if(!isValidObjectId(commentId)){
        throw new ApiError(400,"video u want to toogle didnt exist")
    }
    const comment=await Comment.findById(commentId)

    if(!comment){
        throw new ApiError(404,"comment did not exist")
    }

    const existingLike=await Like.findOne({
        comment:commentId,
        likedBy:userId
    });

    if(existingLike){
     await Like.findByIdAndDelete(existingLike._id);
     return res.status(200).json(new ApiResponse(200,{isLiked:false},"Video unliked successfully"))
    }

    await Like.create({
        comment:commentId,
        likedBy:userId
    })

    return res.status(200).json(
        new ApiResponse(200,{isLiked:true},"comment liked successfully")
    )
});


const getLikedVideos=asyncHandler(async(req,res)=>{
    const userId=req.user?._id;
    const likedVideos=await Like.aggregate([
        {
            $match:{
                likedBy:new mongoose.Types.ObjectId(userId),
                video:{$exists:true,$ne:null}
            }

        },
        {
            $lookup:{ // saare videos joh liked han
                from:"videos",
                localField:"video",
                foreignField:"_id",
                as:"video",
                pipeline:[
                    {
                        $lookup:{ // woh videoes joh iss particular user ke through marked han
                           from:"users",
                           localField:"owner",
                           foreignField:"_id",
                           as:"owner",
                           pipeline:[
                            {
                                $project:{
                                    username:1,
                                    fullName:1,
                                    avatar:1,
                                }
                            }
                           ] 
                        }
                    },
                    {
                        $addFields:{
                            owner:{$first:"$owner"}
                        }
                    }
                ]
            }
        },
        {
            $unwind:"$video"
        },
        {
            $replaceRoot:{
                newRoot:"$video"
            }
        }
    ]);

    return res.status(200).json(
        new ApiResponse(200,likedVideos,"liked videos fetched successfully")
    );
      
})


export{
    toggledVideoLike,
    toggledCommentLike,
    getLikedVideos,
}