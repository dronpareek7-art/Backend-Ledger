import accountModel from "../models/account.model.js";
import transactionModel from "../models/transaction.model.js";
import ledgerModel from "../models/ledger.model.js";
import mongoose from "mongoose";

// an error that carries the HTTP status we want to send
class RequestError extends Error {
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}

function validateInput(accountIds, amount, idempotencyKey) {
    if (!accountIds.every((id) => typeof id === "string" && mongoose.isValidObjectId(id))) {
        throw new RequestError(400, "Invalid account id");
    }
    if (!Number.isFinite(amount) || amount <= 0) {
        throw new RequestError(400, "amount must be a number greater than 0");
    }
    if (typeof idempotencyKey !== "string" || !idempotencyKey.trim()) {
        throw new RequestError(400, "idempotencyKey must be a non-empty string");
    }
}

// reply for an idempotencyKey that was already used
function replyForExisting(res, existing, { fromAccount, toAccount, amount }) {
    const sameRequest =
        existing.fromAccount.equals(fromAccount) &&
        existing.toAccount.equals(toAccount) &&
        existing.amount === amount;

    if (!sameRequest) {
        return res.status(409).json({
            success: false,
            message: "idempotencyKey was already used for a different transaction"
        })
    }
    if (existing.status === "COMPLETED") {
        return res.status(200).json({
            message: "Transaction already processed",
            transaction: existing
        })
    }
    if (existing.status === "PENDING") {
        return res.status(200).json({ message: "Transaction is still processing" })
    }
    if (existing.status === "FAILED") {
        return res.status(500).json({ message: "Transaction processing failed,please try again" })
    }
    return res.status(500).json({ message: "Transaction was reversed please try again" })
}

function handleError(res, error) {
    if (error instanceof RequestError) {
        return res.status(error.status).json({ success: false, message: error.message })
    }
    if (error.code === 11000) {
        return res.status(409).json({ success: false, message: "Duplicate request, please retry" })
    }
    console.error("Transaction Error:", error.message);
    return res.status(500).json({ success: false, message: "Internal server error" })
}

// writes the transaction and both ledger entries inside the given session
async function saveTransaction({ fromAccount, toAccount, amount, idempotencyKey }, session) {
    const [transaction] = await transactionModel.create([{
        fromAccount,
        toAccount,
        amount,
        idempotencyKey,
        status: "PENDING"
    }], { session });

    // sender loses money
    await ledgerModel.create([{
        account: fromAccount,
        amount,
        transaction: transaction._id,
        type: "DEBIT"
    }], { session });

    // receiver gets money
    await ledgerModel.create([{
        account: toAccount,
        amount,
        transaction: transaction._id,
        type: "CREDIT"
    }], { session });

    transaction.status = "COMPLETED";
    await transaction.save({ session });
    return transaction;
}

function checkAccounts(from, to) {
    if (from._id.equals(to._id)) {
        throw new RequestError(400, "fromAccount and toAccount cannot be the same");
    }
    if (from.status !== "ACTIVE" || to.status !== "ACTIVE") {
        throw new RequestError(400, "Both fromAccount and toAccount must be ACTIVE to process transaction");
    }
    if (from.currency !== to.currency) {
        throw new RequestError(400, "Both accounts must use the same currency");
    }
}

export async function createTransaction(req, res) {
    let session;
    try {
        const { fromAccount, toAccount, amount, idempotencyKey } = req.body ?? {};

        if (!fromAccount || !toAccount || amount === undefined || !idempotencyKey) {
            throw new RequestError(400, "fromAccount, toAccount, amount and idempotencyKey are required fields");
        }
        validateInput([fromAccount, toAccount], amount, idempotencyKey);

        // the sender account must belong to the logged in user
        const fromUserAccount = await accountModel.findOne({ _id: fromAccount, user: req.user._id });
        const toUserAccount = await accountModel.findById(toAccount);

        if (!fromUserAccount || !toUserAccount) {
            throw new RequestError(400, "Invalid fromAccount or toAccount");
        }

        const request = { fromAccount, toAccount, amount, idempotencyKey };
        let existing = await transactionModel.findOne({ idempotencyKey });
        if (existing) {
            return replyForExisting(res, existing, request);
        }

        checkAccounts(fromUserAccount, toUserAccount);

        session = await mongoose.startSession();
        let transaction;

        // withTransaction commits, aborts on error, and retries on write conflicts
        await session.withTransaction(async () => {
            // lock the sender first, then read the balance
            await accountModel.updateOne({ _id: fromAccount }, { $inc: { lockVersion: 1 } }, { session });

            existing = await transactionModel.findOne({ idempotencyKey }).session(session);
            if (existing) return;

            const balance = await fromUserAccount.getBalance(session);
            if (balance < amount) {
                throw new RequestError(400, `Insufficient Balance. Current balance is ${balance}, requested amount is ${amount}`);
            }
            transaction = await saveTransaction(request, session);
        });

        if (existing) {
            return replyForExisting(res, existing, request);
        }

        return res.status(201).json({
            message: "Transaction Completed Successfully",
            transaction
        })
    } catch (error) {
        return handleError(res, error);
    } finally {
        await session?.endSession();
    }
}

export async function createInitialFundsTransaction(req, res) {
    let session;
    try {
        const { toAccount, amount, idempotencyKey } = req.body ?? {};

        if (!toAccount || amount === undefined || !idempotencyKey) {
            throw new RequestError(400, "All fields are required");
        }
        validateInput([toAccount], amount, idempotencyKey);

        const toUserAccount = await accountModel.findById(toAccount);
        if (!toUserAccount) {
            throw new RequestError(400, "Invalid toAccount");
        }

        const fromUserAccount = await accountModel.findOne({ user: req.user._id });
        if (!fromUserAccount) {
            throw new RequestError(400, "System user account is not found");
        }

        const request = { fromAccount: fromUserAccount._id, toAccount, amount, idempotencyKey };
        const existing = await transactionModel.findOne({ idempotencyKey });
        if (existing) {
            return replyForExisting(res, existing, request);
        }

        checkAccounts(fromUserAccount, toUserAccount);

        session = await mongoose.startSession();
        let transaction;
        await session.withTransaction(async () => {
            transaction = await saveTransaction(request, session);
        });

        return res.status(201).json({
            message: "Initial fund transaction completed successfully",
            transaction
        })
    } catch (error) {
        return handleError(res, error);
    } finally {
        await session?.endSession();
    }
}

// latest transactions of the logged in user, both sent and received
export async function getTransactionHistory(req, res) {
    try {
        const ids = await accountModel.find({ user: req.user._id }).distinct("_id");
        const withName = { select: "user", populate: { path: "user", select: "name" } };

        const list = await transactionModel
            .find({ $or: [{ fromAccount: { $in: ids } }, { toAccount: { $in: ids } }] })
            .sort({ createdAt: -1 })
            .limit(20)
            .populate({ path: "fromAccount", ...withName })
            .populate({ path: "toAccount", ...withName });

        const transactions = list.map((t) => {
            const sent = ids.some((id) => id.equals(t.fromAccount?._id));
            const other = sent ? t.toAccount : t.fromAccount;
            const isBonus = t.idempotencyKey === `welcome-${req.user._id}`;
            return {
                _id: t._id,
                direction: sent ? "sent" : "received",
                name: isBonus ? "Welcome bonus" : other?.user?.name ?? "Unknown account",
                amount: t.amount,
                status: t.status,
                createdAt: t.createdAt
            };
        });

        return res.status(200).json({ transactions })
    } catch (error) {
        return handleError(res, error);
    }
}
