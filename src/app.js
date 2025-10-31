import express, { urlencoded } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
const app=express();

//basic configurations
app.use(express.json({limit: "16kb"}));
app.use(urlencoded({extended: true,limit: "16kb"}));
app.use(express.static("public"));
app.use(cookieParser())
//cors configuration
app.use(cors({
    origin: process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",")
    : ["http://localhost:8000"],
    credentials:true,
    methods: ["GET","POST","PUT","PATCH","DELETE","OPTIONS"],
    allowedHeaders: ["Authorization","Content-Type"]
}))

//import the routes

import healthcheckrouter from "./routes/healthcheck.routes.js"

import authrouter from "./routes/auth.routes.js"

app.use("/api/v1/healthcheck",healthcheckrouter);
app.use("/api/v1/auth",authrouter);

app.get("/",(req,res)=>{
    res.send("Welcome to basecampy");
})

app.get("/instagram",(req,res)=>{
    res.send("Welcome to instagram !!!")
})

export default app;