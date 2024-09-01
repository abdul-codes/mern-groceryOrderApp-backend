import express, { Request, Response } from "express"
import cors from "cors"
import connectDB from "./config/db"
import dotenv from "dotenv"
import "dotenv/config";
import MyUserRoutes from "./routes/MyUserRoutes"

dotenv.config()

const port = process.env.PORT || 5000
connectDB()

const app = express()
app.use(cors())
app.use(express.json())


app.use("/api/my/user", MyUserRoutes)

app.listen(port, () => {
    console.log("Server started on port 5000");
    
})