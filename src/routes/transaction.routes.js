import express from "express";
import { createInitialFundsTransaction, createTransaction } from "../controllers/transaction.controller.js";
import { authMiddleware, authSystemUserMiddleware } from "../middlewares/auth.middleware.js";

const transactionRouter = express.Router();


transactionRouter.post("/", authMiddleware, createTransaction)
transactionRouter.post("/initial-funds", authSystemUserMiddleware, createInitialFundsTransaction)

export default transactionRouter;