// require('dotenv').config({path:'./env'}) // yha per hi environment variablesload krdiye taki subme load hojaye 
import dns from"node:dns";
dns.setServers(["8.8.8.8","1.1.1.1"]);


import dotenv from"dotenv"
import mongoose from "mongoose";
import {DB_NAME} from "./constants.js"
import connectDB from "./db/index.js"
import {app} from './app.js'

dotenv.config({
    path:'./.env'  // all the variables inside the env becomes available in the process.env u can access via it
})
//yeh apkitareeke kokharabh krega 
 connectDB()
 .then(()=>{
    app.listen(process.env.PORT|| 8000,()=>{
        console.log(`Server is running at port : ${process.env.PORT}`);
    })
 })
 .catch((err)=>{
    console.log("MONGO db connection failed!!!!",err)
 })
























// approch 1
// function connectDB(){}

// connectDB()


// approch 2 iffi database se jabh bhi baat kro isse kro
// import express from "express"
// const app=express()
// ;(async ()=>{
//     try{
//     await  mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)
//     app.on("errror",(error)=>{
//         console.log("ERRR:",error);
//         throw error
//     })

//     app.listen(process.env.PORT,()=>{
//         console.log(`App is listening on port ${process.env.PORT}`);
//     })
//     }catch(error){
//         console.error("ERROR:",error)
//         throw err
//     }
// })()