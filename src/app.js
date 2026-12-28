import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"


const app=express()

app.use(cors({
    origin:process.env.CORS_ORIGIN,
    credentials:true
}))

app.use(express.json({limit:"16kb"})) // phle express kesath bodyparser use krte the abh need nhi padhti 
app.use(express.urlencoded({extended:true,limit:"16kb"}))
app.use(express.static("public")) // public folder for asssits files and all
app.use(cookieParser())



// routes import 
import userRouter from './routes/user.routes.js'
import videoRouter from './routes/video.routes.js'
import tweetRouter from './routes/tweet.routes.js'
import likeRouter from './routes/like.routes.js'
import playlistRouter from './routes/playlist.routes.js'
import subscriptionRouter from './routes/subscription.routes.js'
import healthcheckRouter from './routes/healthcheck.routes.js'
import commentRouter from './routes/comment.routes.js'
import dashboardRouter from './routes/dashboard.routes.js'
//routes declaration
//app.get abh aap use nhi kr skte apko middleware lana hi padega yha per
// app.use("/users",userRouter) hum isko ese na likh ke api ke terms melikhenge
 app.use("/api/v1/users",userRouter) // then aap iske aageroute define kroge 
 // http://localhost:8000/api/v1/users/register
//http://localhost:8000/users/register
app.use("/api/v1/video",videoRouter)
app.use("/api/v1/tweet",tweetRouter)
app.use("/api/v1/like",likeRouter)
app.use("/api/v1/playlist",playlistRouter)
app.use("/api/v1/subscription",subscriptionRouter)
app.use("/api/v1/healthcheck",healthcheckRouter)
app.use("/api/v1/comment",commentRouter)
app.use("/api/v1/dashboard",dashboardRouter)

export{app}
