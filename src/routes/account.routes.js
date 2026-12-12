import express from "express";
import {authMiddleware} from "../middlewares/auth.middleware.js";
import {createAccount, getAccountBalanceController, getUserAccountController} from "../controllers/account.controller.js";

const accountRouter = express.Router();

accountRouter.post("/",authMiddleware,createAccount);
accountRouter.get("/",authMiddleware,getUserAccountController);
accountRouter.get("/balance/:accountId",authMiddleware,getAccountBalanceController);

export default accountRouter;