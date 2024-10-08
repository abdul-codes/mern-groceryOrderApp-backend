import express from "express"
import { param } from "express-validator"
import RestaurantController from "../controllers/RestaurantController"
import { AuthRequest } from "../types";

const router = express.Router()


// router.get(
//     "/:retaurantId", 
//     param("retaurantId")
//     .isString()
//     .trim()
//     .notEmpty()
//     .withMessage("RestaurantId must be a valid string"),
//     (req, res) => RestaurantController.getRestaurant(req as AuthRequest, res)

// )

// /api/restaurant/search/london

router.get(
    "/search/:city",
    param("city").isString().trim().notEmpty().withMessage("City must be a valid string"),
    (req, res) => RestaurantController.searchRestaurants(req as AuthRequest, res)
);

export default router