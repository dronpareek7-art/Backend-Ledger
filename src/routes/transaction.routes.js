import express from "express";
import { createTransaction } from "../controllers/transaction.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";

const transactionRouter = express.Router();


transactionRouter.post("/",authMiddleware,createTransaction)

export default transactionRouter;