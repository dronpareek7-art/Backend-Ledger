import mongoose from "mongoose";
import userModel from "../models/user.model.js";
import accountModel from "../models/account.model.js";
import transactionModel from "../models/transaction.model.js";
import ledgerModel from "../models/ledger.model.js";

const BONUS = 5000;

export async function giveWelcomeBonus(account) {
    const systemUser = await userModel.findOne({ systemUser: true });
    const from = systemUser && await accountModel.findOne({ user: systemUser._id });
    if (!from || from.user.equals(account.user)) return;

    // one key per user, so nobody gets the bonus twice
    const idempotencyKey = `welcome-${account.user}`;
    if (await transactionModel.exists({ idempotencyKey })) return;

    const session = await mongoose.startSession();
    try {
        await session.withTransaction(async () => {
            const [transaction] = await transactionModel.create([{
                fromAccount: from._id, toAccount: account._id,
                amount: BONUS, idempotencyKey, status: "COMPLETED"
            }], { session });

            await ledgerModel.create([
                { account: from._id, amount: BONUS, transaction: transaction._id, type: "DEBIT" },
                { account: account._id, amount: BONUS, transaction: transaction._id, type: "CREDIT" }
            ], { session, ordered: true });
        });
    } finally {
        await session.endSession();
    }
}
