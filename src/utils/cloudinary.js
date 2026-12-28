import {v2 as cloudinary} from "cloudinary"
import fs from "fs" 

cloudinary.config({
    cloud_name:process.env.CLOUDINARY_CLOUD_NAME,
    api_key:process.env.CLOUDINARY_API_KEY,
    api_secret:process.env.CLOUDINARY_API_SECRET
});


const uploadOnCloudinary=async(localFilePath)=>{
    try{
        if(!localFilePath) return null
        //upload the file on claudinary
       const response=await cloudinary.uploader.upload(localFilePath,{resource_type:"auto"})
        // file has been uploaded sucessfully
        console.log("file is uploaded on cloudinary",response.url);
        fs.unlinkSync(localFilePath)
        return response;
    }catch(error){
   console.log("CLOUDINARY ERROR:",error)
   fs.unlinkSync(localFilePath) // remove the locally saved temporary file as the upload operation got failed 
    return null
}
}

function extractCloudinaryPublicId(url){
    if(!url||typeof url !=="String")
     
    try{
        const { pathname}=new URL(url);
        const match=pathname.match(/\/upload\/(?:v\d+\/)?(.+?)\.[^/.]+$/);
        return match?match[1]:null;
    }
    catch{
        return null;
    }
}

export {uploadOnCloudinary,extractCloudinaryPublicId}