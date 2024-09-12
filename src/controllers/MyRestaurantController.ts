import { Request, Response } from "express";
import Restaurant from "../models/restaurant";
import { AuthRequest } from "../types";
import mongoose from "mongoose";
import cloudinary from "cloudinary"


const createMyRestaurant =  async (req: AuthRequest, res: Response) => {
    try {
        const existingRestaurant  = await Restaurant.find({user: req.userId})
        if (existingRestaurant) {
            res.status(409).json({message: "User restaurant already exists"})
        }
        const image = req.file as Express.Multer.File
        const base64Image = Buffer.from(image.buffer).toString()
        const dataURI = `data: ${image.mimetype};base64, ${base64Image}`
        const uploadReponse = await cloudinary.v2.uploader.upload(dataURI)

        const restaurant  = new Restaurant(req.body) 
        restaurant.imageUrl = uploadReponse.url
        restaurant.user  = new mongoose.Types.ObjectId(req.userId)
        restaurant.lastUpdated = new Date()
        await restaurant.save()
        res.status(201).send(restaurant)

    } catch (error) {
        console.log(error);
        res.status(500).json("Something went wrong")
        
    }
}

export default {createMyRestaurant}