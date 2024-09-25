import express from "express"
import { param } from "express-validator"
const router = express.Router()

// /api/restaurant/search/london

router.get("/search/:city", param("city").isString().trim().notEmpty().withMessage("City must be a vaild string "), RestaurantController.searchRestaurants)