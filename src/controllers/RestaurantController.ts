import { Response, Request } from "express";
import { AuthRequest } from "../types";
import Restaurant from "../models/restaurant";
import { cacheGet, cacheSet, CACHE_TTL } from "../utils/cache";

const ALLOWED_SORT_FIELDS = new Set(["lastUpdated", "estimatedDeliveryTime", "deliveryPrice"]);

const getRestaurant = async (req: Request, res: Response) => {
    try {
        const restaurantId = req.params.restaurantId;
        const cacheKey = `restaurant:detail:${restaurantId}`;

        const cached = await cacheGet<Record<string, unknown>>(cacheKey);
        if (cached) {
            return res.json(cached);
        }

        const restaurant = await Restaurant.findById(restaurantId);
        if (!restaurant) {
            return res.status(404).json({ message: "Restaurant not found" });
        }

        await cacheSet(cacheKey, restaurant, CACHE_TTL.restaurant);
        res.json(restaurant);
    } catch (error) {
        console.log(error);
        res.status(500).json({ message: "Something went wrong" });
    }
};

const searchRestaurants = async (req: AuthRequest, res: Response) => {
    try {
        const city = req.params.city;

        const searchQuery = (req.query.searchQuery as string) || "";
        const selectedCuisines = (req.query.selectedCuisines as string) || "";
        const requestedSort = req.query.sortOption as string;
        const sortOption = ALLOWED_SORT_FIELDS.has(requestedSort) ? requestedSort : "lastUpdated";
        const page = parseInt(req.query.page as string) || 1;

        const cacheKey = [
            "restaurant:search",
            encodeURIComponent(city),
            encodeURIComponent(searchQuery),
            encodeURIComponent(selectedCuisines),
            sortOption,
            page,
        ].join(":");

        const cached = await cacheGet<Record<string, unknown>>(cacheKey);
        if (cached) {
            return res.json(cached);
        }

        let query: any = {};
        query["city"] = new RegExp(city, "i");
        const cityCheck = await Restaurant.countDocuments(query);
        if (cityCheck === 0) {
            return res.status(404).json({
                data: [],
                pagination: {
                    total: 0,
                    page: 1,
                    pages: 1
                }
            });
        }
        if (selectedCuisines) {
            const cuisinesArray = selectedCuisines.split(",").map((cuisine) => new RegExp(cuisine, "i"));

            query["cuisines"] = { $all: cuisinesArray };
        }
        if (searchQuery) {
            const searchRegex = new RegExp(searchQuery, "i");
            query["$or"] = [
                { restaurantName: searchRegex },
                { cuisines: { $in: [searchRegex] } }
            ];
        }
        const pageSize = 10;
        const skip = (page - 1) * pageSize;
        const restaurants = await Restaurant.find(query).sort({ [sortOption]: 1 }).skip(skip).limit(pageSize).lean();

        const total = await Restaurant.countDocuments(query);

        const response = {
            data: restaurants,
            pagination: {
                total,
                page,
                pages: Math.ceil(total / pageSize)
            }
        };

        await cacheSet(cacheKey, response, CACHE_TTL.restaurantSearch);
        res.json(response);
    } catch (error) {
        console.log("Search error: ", error);
        res.status(500).json({ message: "Something went wrong" });
    }
};

export default { searchRestaurants, getRestaurant };
