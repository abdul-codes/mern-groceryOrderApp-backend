import express, { Request, Response } from "express"
import cors from "cors"
import connectDB from "./config/db"
import dotenv from "dotenv"
import "dotenv/config";
import {v2 as cloudinary} from "cloudinary"
import MyUserRoutes from "./routes/MyUserRoutes"

dotenv.config()

const port = process.env.PORT || 7000
connectDB()

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_SECRET,
    api_secret: process.env.CLOUDINARY_API_SECRET
})
const app = express()
app.use(cors())
app.use(express.json())

app.get("/health", async (req: Request, res: Response) => {
    res.send({ message: "Health OK!" })
})

app.use("/api/my/user", MyUserRoutes)

app.listen(port, () => {
    console.log("Server started on port 7000");

})