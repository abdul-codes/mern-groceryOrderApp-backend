import { NextFunction, Request, Response } from "express"
import { body, validationResult } from "express-validator"

const handleValidationErrors = async(req: Request, res: Response, next: NextFunction) => {
    const errors = validationResult(req)
    if (!errors.isEmpty()) {
        return res.status(400).json({errors: errors.array() })
    }
    next()
}

export const validateMyUserRequest = [
    body("name").isString().notEmpty().withMessage("Name is required"),
    body("addressLine1").isString().notEmpty().withMessage("addressLine1 must be a string"),
    body("city").isString().notEmpty().withMessage("city must be a string"),
    body("country").isString().notEmpty().withMessage("country must be a string"),
    handleValidationErrors,    
]

export const validateMyRestaurantRequest = [
    body("restaurantName").isString().notEmpty().withMessage("restaurantName is required"),
    body("deliveryPrice").isFloat({min: 0}).notEmpty().withMessage("deliveryPrice must be a positive number"),
    body("estimatedDeliveryTime").isInt({min: 0}).withMessage("Estimated delivery time must be a positive integer"),
    body("city").isString().notEmpty().withMessage("city must be a string"),
    body("country").isString().notEmpty().withMessage("country must be a string"),
    body("cuisines").isArray().withMessage("Cuisines must be an array").not().isEmpty().withMessage("Cuisines array cannot be empty"),
    body("menuItems").isArray().withMessage("Menu Items is required"),
    body("menuItems.*.name").notEmpty().withMessage("Menu Item name is required"),
    body("menuItems.*.price").isFloat({min: 0}).withMessage("Menu Item price is required and must be a positive number"),
    
    handleValidationErrors,
]
