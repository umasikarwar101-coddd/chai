import mongoose from "mongoose";
import {DB_NAME} from "../constants.js";

// database se toh humbar bar baatkrengebutyeh  baar baarlikhna isseacchaek utility file bnalo
const connectDB=async()=>{
  try{
  const connectionInstance= await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)
  console.log(`\n MongoDB connected !! DB HOST: ${connectionInstance.connection.host}`);
  }catch(error){
    console.log("MONGODB connection error",error);
    process.exit(1) //yha per different types of number  se exit aa skte han uhave to check it read about it
  } 
}

export default connectDB