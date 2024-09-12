import { Request, Response } from "express";
import User from "../models/user";
import { AuthRequest } from "../types";


const createCurrentUser = async (req: Request, res: Response) => {
  //1. check if the user exists
  // create the user if it doesn't exist
  // return the user object
  try {
    const { auth0Id, email, name } = req.body

    if (!auth0Id) {
      return res.status(400).json({ message: "auth0Id is required" });
    }
    if (!email) {
      return res.status(400).json({ message: "email is required" });
    }
    if (!name) {
      return res.status(400).json({ message: "name is required" });
    }
    const existingUser = await User.findOne({ auth0Id })
    if (existingUser) {
      return res.status(200).json().send()
    }
    const newUser = new User(req.body)
    await newUser.save()
    res.status(201).json(newUser.toObject())  
  } catch (error) {
    console.log("User error", error);
    res.status(500).json({ message: "Error creating User" })

  }
}

const updateCurrentUser = async (req: AuthRequest, res: Response) => {
  try {
    const { name, addressLine1, country, city } = req.body

    if (!name) {
      return res.status(400).json({ message: "name is required" });
    }
    if (!addressLine1) {
      return res.status(400).json({ message: "addressLine1 is required" });
    }
    if (!country) {
      return res.status(400).json({ message: "country is required" });
    }
    if (!city) {
      return res.status(400).json({ message: "city is required" });
    }
    const user = await User.findById(req.userId)

    if (!user) {
      return res.status(404).json({ message: "User not found" })
    }
    user.name = name;
    user.addressLine1 = addressLine1
    user.city = city
    user.country = country

    await user.save()
    res.send(user)

  } catch (error) {
    res.status(500).json({ message: "Error updating user" })
  }
}

const getCurrentUser = async (req: AuthRequest, res: Response) => {
  try {
    const currentUser = await User.findOne({ _id: req.userId })
    if (!currentUser) {
      return res.status(404).json({ message: "User not found" })
    }
    res.json(currentUser)
  } catch (error) {
    console.log(error);

    res.status(500).json({ message: "SOmething went wrong" })
  }
}

export default { createCurrentUser, updateCurrentUser, getCurrentUser }
