import mongoose, { isValidObjectId } from "mongoose";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import {Subscription} from"../models/subscription.model.js"
import {Playlist} from"../models/playlist.model.js"
import {Video} from "../models/video.model.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js";



const createPlaylist=asyncHandler(async(req,res)=>{
    const {name,description}=req.body
    if(!name?.trim()||!description?.trim()){
        throw new ApiError(400,"Name and the description didnt exist")
    }

    const playlist=await Playlist.create({
        name:name.trim(),
        description:description.trim(),
        owner:req.user?._id,
        videos:[]
    })
    if(!playlist){
        throw new ApiError(500,"Failed to create a playlist")
    }

    return res.status(201).json(
        new ApiResponse(201,playlist,"Playlist created successfully")
    )
});

const getPlaylistById=asyncHandler(async(req,res)=>{
    const {playlistId}=req.params
    if(!isValidObjectId(playlistId)){
        throw new ApiError(400,"the playlist id is not valid")
    }

    const playlist=await Playlist.findById(playlistId)
    .populate("owner","username fullname avatar") // this is for that playlist that each playlist owner 
    .populate({
        path:"videos",
        select:"title thumbnail duration views owner",
        populate:{
            path:"owner",
            select:"username fullname avatar"
        }
    })     // this one is for the path:video that 
    
    if(!playlist){
        throw new ApiError(203,"the playlist does not exist")
    }

    return res.status(200).json(
        new ApiResponse(200,playlist,"Playlist fetched successfully")
    );

})

const getUserPlaylists=asyncHandler(async(req,res)=>{
    const {userId}=req.params
    if(!isValidObjectId(userId)){
        throw new ApiError(400,"there is no user exists")
    }
    const playlists=await Playlist.find({owner:userId})
    .populate("videos","title thumbnail duration views isPublished")
    .sort({createdAt:-1});

    return res.status(200).json(
        new ApiResponse(200,playlists,"User  playlists fetched successfully")
    )
})

const addVideoToPlaylist=asyncHandler(async(req,res)=>{
    const {playlistId,videoId}=req.params

    const playlist=await Playlist.findById(playlistId) // id values accept krte han that means {} nhi aayega
    const video=await Video.findById(videoId)
    if(!playlist||!video){
        throw new ApiError(404,"the playlist or the video given didnt exists")
    }

    if(playlist.owner.toString()!=req.user?._id.toString()){
        throw new ApiError(403,"you are not allowed to modify this playlist ")
    }

   const updatedPlaylist=await Playlist.findByIdAndUpdate(
    playlistId,
    {
        $addToSet:{
            videos:videoId
        }
    },
    {
        new:true
    }
   );

   return res.status(200).json(
    new ApiResponse(200,updatedPlaylist,"Video added to playlist successfully")
   );
})

const removeVideoFromPlaylist=asyncHandler(async(req,res)=>{
    const{playlistId,videoId}=req.params
    
    const playlist=await Playlist.findById(playlistId) // id values accept krte han that means {} nhi aayega
    const video=await Video.findById(video)
    if(!playlist||!video){
        throw new ApiError(404,"the playlist or the video given didnt exists")
    }

    if(playlist.owner.toString()!=req.user?._id.toString()){
        throw new ApiError(403,"you are not allowed to modify this playlist ")
    }

   const deletePlaylist=await Playlist.findByIdAndUpdate(
    playlistId,
    {
       $pull:{
            videos:videoId
        }
    },
    {
        new:true
    }
   );

   return res.status(200).json(
    new ApiResponse(200,deletePlaylist,"Video deleted to playlist successfully")
   );
    
})

const deletePlaylist=asyncHandler(async(req,res)=>{
    const{playlistId}=req.params
    if(!isValidObjectId(playlistId)){
        throw new ApiError(404,"there do not existed the playlist u want to delete")
    } 
    const playlist=await Playlist.findById(playlistId)
    if(!playlist){ // always yse is validobject id
        throw new ApiError(404,"playlist didnot found")
    }

    if(playlist.owner.toString()!=req.user?._id.toString()){
        throw new ApiError(403,"there is no authority to delete so") //403 for unauthorized actions 
    }

    await Playlist.findByIdAndDelete(playlistId)
    
    return res.status(200).json(
        new ApiResponse(200,{},"playlist deleted successfully")
    )
})

const updatePlaylist=asyncHandler(async(req,res)=>{
    const {playlistId}=req.params
    const {name,description}=req.body

     if(!isValidObjectId(playlistId)){
        throw new ApiError(404,"there do not existed the playlist u want to delete")
    } 

    if(!name?.trim()||!description?.trim()){
        throw new ApiError(400,"invalid name and des")
    }

    const playlist=await Playlist.findById(playlistId)
    if(!playlist){ // always yse is validobject id
        throw new ApiError(404,"playlist didnot found")
    }

    if(playlist.owner.toString()!=req.user?._id.toString()){
        throw new ApiError(403,"there is no authority to delete so") //403 for unauthorized actions 
    }

    const update=await Playlist.findByIdAndUpdate(
        playlistId,
        {
        $set:{
            name:name.trim(),
            description:description.trim(),
        }
    },
    {
        new:true,
    }
    )
   
     return res.status(200).json(
        new ApiResponse(200,{},"playlist updated successfully")
    );

})



export{
    createPlaylist,
    getUserPlaylists,
    getPlaylistById,
    addVideoToPlaylist,
    removeVideoFromPlaylist,
    deletePlaylist,
    updatePlaylist
    
}
