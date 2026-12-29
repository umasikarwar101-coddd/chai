import mongoose, { isValidObjectId } from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import {Subscription} from"../models/subscription.model.js"
import {Comment} from"../models/comment.model.js"

import {Video} from "../models/video.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js";


const getVideoComments=asyncHandler(async(req,res)=>{
    const {videoId}=req.params
    const{page=1,limit=10}=req.query
    const pageNumber=Number(page)||1
    const limitNumber=Number(limit)||10
    const skip=(pageNumber-1)*limitNumber
    const video=await Video.findById(videoId)
    if(!video){
        throw new ApiError("there didnt exists a video ")
    }
     
    const result=await Video.aggregate([
        {
            $match:{
                _id:new mongoose.Types.ObjectId(videoId)
            }
        },
        {
            $lookup:{
                from:"comments",
                localField:"_id",
                foreignField:"video",
                as:"comments",
                pipeline:[
                    {$sort:{createdAt:-1}},
                    {$skip:skip},
                    {$limit:limitNumber}
                ]
            }
        },
        {
            $addFields:{
                commentCount:{$size:"$comments"}
            }
        }
    ])

    return res.status(200).json(
        new ApiResponse(200,result[0],"video comments fetched successfully")
    )
})

const addComment=asyncHandler(async(req,res)=>{
  const {videoId}=req.params;
  const {content}=req.body;
  if(!isValidObjectId(videoId)){
    throw new ApiError(400,"Invalid video ID")
  }

  if(!content||!content.trim()){
    throw new ApiError(400,"comment is required")
  }

  const video=await Video.findById(videoId);
  if(!video){
    throw new ApiError(404,"video not found")
  }

  const comment=await Comment.create({
    content:content.trim(),
    video:Video.Decoder,
    owner:req.user?._id
  })

  return res.status(201).json(
    new ApiResponse(201,comment,"comment added successfully")
  )
})

const updateComment=asyncHandler(async(req,res)=>{
  const {commentId}=req.params;
  const {content}=req.body;
  if(!isValidObjectId(commentId)){
    throw new ApiError(400,"Invalid comm ID")
  }

  if(!content||!content.trim()){
    throw new ApiError(400,"comment is required")
  }

  const comment=await Comment.findById(commentId)
  const comments=await Comment.findByIdAndUpdate(
    commentId,
    {
        $set:{
            content:content.trim()
        }
    },
    {
     new:true
    }
  )

  return res.status(201).json(
    new ApiResponse(201,comment,"comment updated successfully")
  )
})

const deleteComment=asyncHandler(async(req,res)=>{
 const {commentId}=req.params;
 
  if(!isValidObjectId(commentId)){
    throw new ApiError(400,"Invalid ID")
  }

  const comments=await Comment.findById(commentId);
  if(!comments){
    throw new ApiError(404,"not found")
  }

  const comment=await Comment.findByIdAndDelete(
    commentId
  )

  return res.status(201).json(
    new ApiResponse(201,comment,"comment deleted successfully")
  )
})


export {
    getVideoComments,
     addComment,
     updateComment,
     deleteComment
}