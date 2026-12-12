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

export async function getUserAccountController(req, res) {

    const accounts = await accountModel.find({
        user: req.user._id
    });

    res.status(200).json({
        success: true,
        message: "fetched all accounts",
        accounts
    })
}
export async function getAccountBalanceController(req, res) {
    const { accountId } = req.params;

    const account = await accountModel.findOne({
        _id: accountId,
        user: req.user._id
    });

    if (!account) {
        return res.status(404).json({
            message: "Account Not Found"
        })
    };

    const balance = await account.getBalance();

    res.status(200).json({
        accountId: account._id,
        balance: balance
    })

}