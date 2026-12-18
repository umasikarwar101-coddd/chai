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

//routes declaration
//app.get abh aap use nhi kr skte apko middleware lana hi padega yha per
// app.use("/users",userRouter) hum isko ese na likh ke api ke terms melikhenge
 app.use("/api/v1/users",userRouter) // then aap iske aageroute define kroge 
 // http://localhost:8000/api/v1/users/register
//http://localhost:8000/users/register
export{app}
