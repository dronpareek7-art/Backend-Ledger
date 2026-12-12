import express from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { login, register, userLogOutController } from "../controllers/auth.controller.js";


const authRouter = express.Router();

authRouter.post("/register", register)
authRouter.post("/login", login)
authRouter.post("/logout", userLogOutController)
authRouter.get("/me", authMiddleware, (req, res) => {
    const { _id, name, email } = req.user;
    res.status(200).json({ user: { _id, name, email } })
})

export default authRouter;