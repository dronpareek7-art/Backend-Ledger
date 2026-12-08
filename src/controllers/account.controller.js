import accountModel from "../models/account.model.js";

export async function createAccount(req, res) {
    try {
        const user = req.user;

        const account = await accountModel.create({
            user: user._id,
        })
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