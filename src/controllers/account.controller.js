import mongoose from "mongoose";
import { giveWelcomeBonus } from "../services/welcomeBonus.service.js";
import userModel from "../models/user.model.js";
import accountModel from "../models/account.model.js";

export async function createAccount(req, res) {
    try {
        const user = req.user;

        const account = await accountModel.create({
            user: user._id,
        })

        try {
            await giveWelcomeBonus(account);
        } catch (error) {
            console.error("Welcome Bonus Error:", error.message);
        }
        return res.status(201).json({
            success: true,
            message: "Account created successfully",
            account
        })
    }
    catch (error) {
        console.error("Create Account Error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

export async function getUserAccountController(req, res) {
    try {
        const accounts = await accountModel.find({
            user: req.user._id
        });

        return res.status(200).json({
            success: true,
            message: "fetched all accounts",
            accounts
        })
    } catch (error) {
        console.error("Get Accounts Error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

export async function getAccountBalanceController(req, res) {
    try {
        const { accountId } = req.params;

        if (!mongoose.isValidObjectId(accountId)) {
            return res.status(400).json({
                message: "Invalid accountId"
            })
        }

        const account = await accountModel.findOne({
            _id: accountId,
            user: req.user._id
        });

        if (!account) {
            return res.status(404).json({
                message: "Account Not Found"
            })
        }

        const balance = await account.getBalance();

        return res.status(200).json({
            accountId: account._id,
            balance: balance
        })
    } catch (error) {
        console.error("Get Balance Error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Internal server error"
        })
    }
}

// demo people everyone can pay; never sends email or balance
export async function getAccountDirectoryController(req, res) {
    try {
        const users = await userModel.find({ isDemo: true }).sort({ createdAt: 1 }).limit(5);

        const accounts = await Promise.all(users.map(async (user) => {
            const account = await accountModel.findOne({ user: user._id, status: "ACTIVE" });
            return account && {
                accountId: account._id,
                name: user.name,
                currency: account.currency,
                status: account.status
            };
        }));

        return res.status(200).json({ accounts: accounts.filter(Boolean) })
    } catch (error) {
        console.error("Directory Error:", error.message);
        return res.status(500).json({ success: false, message: "Internal server error" })
    }
}
