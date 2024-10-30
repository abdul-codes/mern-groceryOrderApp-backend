import express from "express";
import multer from "multer";
import { AuthRequest } from "../types";
import { jwtCheck, jwtParse } from "../middleware/auth";
import MyRestaurantController from "../controllers/MyRestaurantController";

const router = express.Router()
const storage = multer.memoryStorage()
const upload = multer({
    storage: storage,
    limits: { 
        fileSize: 5 * 1024 * 1024 //5mb
    }
})

// api/my/restaurant

router.get("/order", jwtCheck, jwtParse, MyRestaurantController.getMyRestaurant)

router.get("/", jwtCheck, jwtParse, MyRestaurantController.getMyRestaurant);

router.patch("/order/:orderId/status", jwtCheck, jwtParse, MyRestaurantController.updateOrderStatus)


router.put("/", upload.single("imageFile"), jwtCheck, jwtParse, MyRestaurantController.updateMyRestaurant)


router.post("/", upload.single("imageFile"), jwtCheck, jwtParse, MyRestaurantController.createMyRestaurant)

// router.post("/", upload.single("imageFile"), (req: AuthRequest, res) => {
    //     MyRestaurantController.createMyRestaurant(req, res);
    // });
    
    // mistake of authRequest
    // router.post("/", upload.single("imageFile"), jwtCheck, jwtParse, (req, res) => {
    //     MyRestaurantController.createMyRestaurant(req as AuthRequest, res)
    // })
export default router