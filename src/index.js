import dotenv from "dotenv"
import app from "./app.js"
import connectdb from "./db/index.js";
//defining path for env file
dotenv.config({
    path: "./.env",
});

// let myusername=process.env.database;
// console.log("Value: ",myusername);

// console.log("Start of an backend project");

//index.js should only have port and env..
const port=process.env.PORT || 8000;

app.listen(port,()=>{
    console.log(`Example app listening on port http://localhost:${port}`);
})

connectdb()
    .then(()=>{
        app.listen(port,()=>{
            console.log(`Example app listening on port http://localhost:${port}`);
        });
    })
    .catch((err)=>{
        console.error("Mongodb connection error",err)
        process.exit(1)
    });

