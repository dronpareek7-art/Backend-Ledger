import express from "express"
import authRouter from "./routes/auth.routes.js";
import cookieParser from "cookie-parser";
import accountRouter from "./routes/account.routes.js";
import transactionRouter from "./routes/transaction.routes.js";
// import { verifyEmailConnection } from "./services/email.service.js";


const app = express();
app.use(express.json());
app.use(cookieParser());

app.get("/",(req,res)=>{
    res.send("Hello User , Ledger Service is up and running")
})

app.use("/api/auth", authRouter);
app.use("/api/account", accountRouter);
app.use("/api/transactions", transactionRouter);

// verifyEmailConnection()
// sends errors (for example broken JSON) as JSON, without file paths
app.use((error, req, res, next) => {
    const status = error.status || 500;
    if (status === 500) console.error("Server Error:", error.message);
    res.status(status).json({
        success: false,
        message: status === 500 ? "Internal server error" : "Invalid request"
    })
})

export default app;
