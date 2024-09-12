import express from "express"
import MyUserController from "../controllers/MyUserController"
import { jwtCheck, jwtParse } from "../middleware/auth"
import { AuthRequest } from "../types"
import { validateMyUserRequest } from "../middleware/validation"

const router = express.Router()

// api/my/user
router.get("/", jwtCheck, jwtParse, (req, res) => {

    MyUserController.getCurrentUser(req as AuthRequest, res)
})
router.post("/", jwtCheck, MyUserController.createCurrentUser)
router.put("/", jwtCheck, jwtParse, (req, res) => {

    MyUserController.updateCurrentUser(req as AuthRequest, res)
})
// router.put("/", jwtCheck, jwtParse, validateMyUserRequest, MyUserController.updateCurrentUser(req: Auth))

export default router