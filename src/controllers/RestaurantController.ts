import { Response } from "express";
import { AuthRequest } from "../types";
import Restaurant from "../models/restaurant";

const searchRestaurants = async (req:AuthRequest, res: Response) => {
    try {
        const city = req.params.city
        
        const searchQuery = (req.query.searchQuery as string) || ""
        const selectedCuisines = (req.query.selectedCuisines as string) || ""
        const sortOption = req.query.sortOption as string || "lastUpdated"
        const page = parseInt(req.query.page as string) || 1

        let query: any = {}
        query["city"] = new RegExp(city, "i");
        const cityCheck = await Restaurant.countDocuments(query)
        if (cityCheck) {
            return res.status(404).json([])
        }
        if (selectedCuisines) {
            const cuisinesArray = selectedCuisines.split(",").map((cuisine) => new RegExp(cuisine, "i"))

            query["cuisines"] = {$all: cuisinesArray}
        }
        if (searchQuery) {
            const searchRegex  = new RegExp(searchQuery, "i")
            query["$or"] = [
                {restaurantName: searchRegex},
                {cuisines: {$In: [searchRegex]}}
            ]
        }
        const pageSize = 10
        const skip = (page - 1) * pageSize
        const restaurants = await Restaurant.find(query).sort({[sortOption]: 1})
    } catch (error) {
        console.log("Search error: ", error);
        res.status(500).json({message: "Something went wrong"})
        
    }
}


export default {searchRestaurants}