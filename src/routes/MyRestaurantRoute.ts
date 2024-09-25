import express from "express";
import MyRestaurantController from "../controllers/MyRestaurantController";
import multer from "multer";
import { AuthRequest } from "../types";
import { jwtCheck, jwtParse } from "../middleware/auth";

const router = express.Router()
const storage = multer.memoryStorage()
const upload = multer({
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 //5mb
    }
})

// api/my/restaurant

router.get("/",  jwtCheck, jwtParse, (req, res) => {
    MyRestaurantController.getMyRestaurant(req as AuthRequest, res)
})
router.put("/", upload.single("imageFile"), jwtCheck, jwtParse, (req, res) => {
    MyRestaurantController.updateMyRestaurant(req as AuthRequest, res)
})
router.post("/", upload.single("imageFile"), jwtCheck, jwtParse, (req, res) => {
    MyRestaurantController.createMyRestaurant(req as AuthRequest, res)
})
// router.post("/", upload.single("imageFile"), (req: AuthRequest, res) => {
//     MyRestaurantController.createMyRestaurant(req, res);
// });

export default router