import mongoose, { isValidObjectId } from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import {User} from"../models/user.model.js"
import {Video} from "../models/video.model.js"
import{v2 as cloudinary} from "cloudinary"
import { uploadOnCloudinary,extractCloudinaryPublicId } from "../utils/cloudinary.js";



// saari videos leker aana 
const getAllvideos=asyncHandler(async(req,res)=>{
    const{page=1,limit=10,query,sortBy,sortType,userId}=req.query

    // get all videoes based on query,sort,pagination
     const pipeline=[];
      if(query&& query.trim()){
        const escapedQuery=query.trim().replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
      pipeline.push({
        $match:{
            $or:[
                {title:{$regex:escapedQuery,$options:"i"}}, //options :iset case insensitivity flag on // regex means that it treat the coming string as the normal string only
                {description:{$regex:escapedQuery,$options:"i"}}
            ]
        }
      });
    }

      // now we would make out the two terms 
      const pageNum=Math.max(1,parseInt(page,10)||1);
      const limitNum=Math.max(1,parseInt(limit,10)||10);


      const aggregate=Video.aggregate(pipeline);
      const videos=await Video.aggregatePaginate(aggregate,{
        page:pageNum,
        limit:limitNum
      });

      return res
      .status(200)
      .json(new ApiResponse(200,videos,"Videos fetched successfully"))
    })

//a publish video krna
const publishAVideo=asyncHandler(async(req,res)=>{
    const{title,description}=req.body
     //TODO :get videos,upload to cloudinary,create video
     // check if both are non empty
     if(!title?.trim()||!description?.trim()){
        throw new ApiError(400,"Title and descriptions are required");
     }
     // get thumbnail,title and descripton as given and the file
      const videoLocalPath=req.files?.videoFile?.[0]?.path;
      const thumbnailLocalPath=req.files?.thumbnail?.[0]?.path;
      if(!videoLocalPath){
        throw new ApiError(400,"Video file is required")
        
    }
     // upload that on the claudinary 
       const videoFile=await uploadOnCloudinary(videoLocalPath);
       const thumbnail=thumbnailLocalPath?await uploadOnCloudinary(thumbnailLocalPath):null;
       if(!videoFile?.url){
        throw new ApiError(500,"failed to upload video file to cloudinary")
       }
     // create it asvideo uska publish as true kr denge  hum
     const video=await Video.create({
        title:title.trim(),
        description:description.trim(),
        videoFile:videoFile.url||videoFile.secure_url||"",
        thumbnail:thumbnail?.url||thumbnail?.secure||"",
        duration:videoFile.duration||0,
        isPublished:true,
        owner:req.user?._id
     })

     return res
     .status(201)
     .json(new ApiResponse(201),video,"Video published successfully")

})

// delete video
const deleteVideo=asyncHandler(async(req,res)=>{
    const{videoId}=req.params
     if(!isValidObjectId(videoId)){
        throw new ApiError(400,"Invalid video id");
     }

     const video=await Video.findById(videoId);
     if(!video){
        throw new ApiError(404,"Video does not exist or not found")
     }

     if(video.owner?.toString()!==req.user?._id?.toString()){
        throw new ApiError(403,"Your are not the eligible user to do the changes and all")
     }

     
    const videoPublicId=extractCloudinaryPublicId(video.videoFile);
    const thumbnailPublicId=extractCloudinaryPublicId(video.thumbnail);


     if(videoPublicId){
        await cloudinary.uploader.destroy(videoPublicId,{  // we cant use video.videoPublicid and all
            resource_type:"video"
        })
     }
     if(thumbnailPublicId){
        await cloudinary.uploader.destroy(thumbnailPublicId,{
            resource_type:"image"
        })
     }

     await Video.findByIdAndDelete(videoId);

     return res 
     .status(200)
     .json(new ApiResponse(200,{deletedVideoId:videoId},"video deleted successfully"))

})  // seekh when ever u upload a content a new id is been alloted

//videoid se fetch krna
const getVideoById=asyncHandler(async(req,res)=>{
    const{ videoId }=req.params

    if(!isValidObjectId(videoId)){
        throw new ApiError(400,"Invalid video ID")
    }
    
    const video=await Video.findById(videoId);

    if(!video){
        throw new ApiError(404,"video url not found");
    }

    if(!video.videoFile){
        throw new ApiError(404,"video url not found");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                video,
                videoUrl:video.videoFile
            },
            "video fetched sucessfully"
        )
    )

})

// update a video
const updateVideo=asyncHandler(async(req,res)=>{
    const {videoId} =req.params
    const{title,description}=req.body

     // video id check kro ki exist krti hae ya nhi if no then error
     if(!isValidObjectId(videoId)){
        throw new ApiError(400,"there is no videoid existence")
     }
     //if yes owner check then fields shape by finsAndUpdateby
     if(!title?.trim()||!description?.trim()){
        throw new ApiError(400,"title and description not found")
     }
     // video find kr li
     const video=await Video.findById(videoId);
     if(!video){
           throw new ApiError(404,"Video does not exist")
     }

     if(video.owner?.toString()!=req.user?._id?.toString()){
        throw new ApiError(403,"you are notauthorized to update the video")
     }
     const updatedFields={
        title:title.trim(),
        description:description.trim()
     };
     const updatedVideo=await Video.findByIdAndUpdate(
        videoId,
        {$set:updatedFields},
        {new:true}
     );
     //then send a response
     return res.status(200).json(
        new ApiResponse(200,updatedVideo,"video updated successfully")
     );
})

// toggle krna publisher
const togglePublishStatus=asyncHandler(async(req,res)=>{
    const {videoId}=req.params

    if(!isValidObjectId(videoId)){
        throw new ApiError(400,"Invalid video id")
    }

    const video=await Video.findById(videoId)
    if(!video){
        throw new ApiError(404,"video does not existence")
    }
    if(video.owner?.toString()!==req.user?._id?.toString()){
        throw new ApiError(403,"you are not authorized to toggle publish status")
    }

    video.isPublished=!video.isPublished;
    await video.save({validateBeforeSave:false})
    
    return res.status(200).json(
        new ApiResponse(
            200,
            {
                _id:video._id,
                isPublished:video.isPublished,
            },
            "Publish status toggled successfully"
        )
    )
})

export{
    getAllvideos,
    publishAVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus
}