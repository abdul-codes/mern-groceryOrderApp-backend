import express from "express"
import MyUserController from "../controllers/MyUserController"
import { jwtCheck, jwtParse } from "../middleware/auth"
import { validateMyUserRequest } from "../middleware/validation"

const router = express.Router()

// api/my/user

router.post("/", jwtCheck, MyUserController.createCurrentUser)
router.get("/", jwtCheck, jwtParse, MyUserController.getCurrentUser)
router.put("/", jwtCheck, jwtParse, MyUserController.updateCurrentUser)

// router.get("/", jwtCheck, jwtParse, (req, res) => {

//     MyUserController.getCurrentUser(req as AuthRequest, res)
// })
// router.post("/", jwtCheck, MyUserController.createCurrentUser)
// router.put("/", jwtCheck, jwtParse, (req, res) => {

//     MyUserController.updateCurrentUser(req as AuthRequest, res)
// })
export default router