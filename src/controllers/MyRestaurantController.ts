import { Request, Response } from "express";
import Restaurant from "../models/restaurant";
import { AuthRequest } from "../types";
import mongoose from "mongoose";

import fs, { rmSync } from "fs";
import cloudinary from "../utils/cloudinary";
import Order from "../models/order";
import { invalidateRestaurantCache } from "../utils/cache";

// Test before implementing
// const testCloudinaryUpload = async () => {
//   try {
//     const filePath = "../backend/assets/casemiro.jpg"; // Replace with your test image path
//     const file = fs.readFileSync(filePath);
//     const base64Image = Buffer.from(file).toString("base64");
//     const dataURI = `data:image/jpg;base64,${base64Image}`;

//     const uploadResponse = await cloudinary.uploader.upload(dataURI);
//     console.log("Cloudinary upload response:", uploadResponse);
//   } catch (error) {
//     console.error("Error uploading to Cloudinary:", error);
//   }
// };

// testCloudinaryUpload();

const getMyRestaurantOrders = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "Restaurant not found" });
    }
    const orders = await Order.find({ restaurant: restaurant._id })
      .populate("restaurant")
      .populate("user");
    res.json(orders);
  } catch (error) {
    res.status(500).json({ message: "Something went wrong" });
  }
};

const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "Order not found" });
    }
    const restaurant = await Restaurant.findById(order.restaurant);
    if (restaurant?.user?._id.toString() !== req.userId) {
      console.log({
        restaurantUserId: restaurant?.user?._id.toString(),
        requestUserId: req.userId,
        areEqual: restaurant?.user?._id.toString() === req.userId,
      });
      return res.status(401).send();
    }

    // Upgrading the upadte other status query
    // Populate restaurant and user data
//     const order = await Order.findById(orderId).populate({
//       path: "restaurant",
//       populate: {
//         path: "user",
//       },
//     });
//     if (!order) {
//       return res.status(404).json({ message: "Order not found" });
//     }
//  const restaurant = await Restaurant.findOne({user: req.user._id});

    // Add more detailed logging
    // console.log("Order data:", {
    //   orderId,
    //   restaurantId: order.restaurant?._id,
    //   restaurantUserId: order.restaurant?.id.user?._id,
    //   requestUserId: req.userId,
    // });


    // if (!order.restaurant?.user?._id) {
    //   return res.status(400).json({ message: "Restaurant user not found" });
    // }

    // if (order.restaurant.user._id.toString() !== req.userId) {
    //   return res.status(401).json({ message: "Unauthorized" });
    // }

    // should you have multiple relationships in your db or should you use query to reach other data
    order.status = status;
    await order.save();
    res.status(200).json(order);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Unable to update order status" });
  }
};

const createMyRestaurant = async (req: Request, res: Response) => {
  try {
    const existingRestaurant = await Restaurant.findOne({ user: req.userId });
    if (existingRestaurant) {
      return res
        .status(409)
        .json({ message: "User restaurant already exists" });
    }
    console.log("No existing restaurant found, proceeding");

    // const image = req.file as Express.Multer.File
    // if (!image) {
    //     console.log("No image file found in the request");
    //     return res.status(400).json({ message: "Image file is required" })
    // }

    // const base64Image = Buffer.from(image.buffer).toString("base64")
    // const dataURI = `data:${image.mimetype};base64,${base64Image}`
    // const uploadResponse = await cloudinary.uploader.upload(dataURI)
    // console.log("Image uploaded to Cloudinary:", uploadResponse.url);

    const imageUrl = await uploadImage(req.file as Express.Multer.File);
    const restaurant = new Restaurant(req.body);
    restaurant.imageUrl = imageUrl;
    restaurant.user = new mongoose.Types.ObjectId(req.userId);
    restaurant.lastUpdated = new Date();
    await restaurant.save();
    await invalidateRestaurantCache();
    res.status(201).send(restaurant);
  } catch (error) {
    console.log(error);
    res.status(500).json("Something went wrong");
  }
};

const getMyRestaurant = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ messsage: "Restaurant not found" });
    }
    res.json(restaurant);
  } catch (error) {
    console.log("getRestaurant Error", error);
    res.status(500).json({ message: "Error fetching restaurant" });
  }
};

const updateMyRestaurant = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "Restaurant not found" });
    }

    restaurant.restaurantName = req.body.restaurantName;
    restaurant.city = req.body.city;
    restaurant.country = req.body.country;
    restaurant.deliveryPrice = req.body.deliveryPrice;
    restaurant.estimatedDeliveryTime = req.body.estimatedDeliveryTime;
    restaurant.cuisines = req.body.cuisines;
    restaurant.menuItems = req.body.menuItems;
    restaurant.lastUpdated = new Date();

    if (req.file) {
      const imageUrl = await uploadImage(req.file as Express.Multer.File);
      restaurant.imageUrl = imageUrl;
    }

    await restaurant.save();
    await invalidateRestaurantCache();
    res.status(200).send(restaurant);
  } catch (error) {
    console.log("Update error", error);

    res.status(500).json({ message: "Something went wrong" });
  }
};

const uploadImage = async (file: Express.Multer.File) => {
  const image = file;
  const base64Image = Buffer.from(image.buffer).toString("base64");
  const dataURI = `data:${image.mimetype};base64,${base64Image}`;

  const uploadReponse = await cloudinary.uploader.upload(dataURI);
  return uploadReponse.url;
};

export default {
  updateOrderStatus,
  createMyRestaurant,
  getMyRestaurant,
  updateMyRestaurant,
  getMyRestaurantOrders,
};

