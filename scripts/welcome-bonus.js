// run once: node scripts/welcome-bonus.js
import "dotenv/config";
import mongoose from "mongoose";
import accountModel from "../src/models/account.model.js";
import { giveWelcomeBonus } from "../src/services/welcomeBonus.service.js";

await mongoose.connect(process.env.MONGO_URI);
for (const account of await accountModel.find().sort({ createdAt: 1 })) {
    await giveWelcomeBonus(account);
}
console.log("Welcome bonus done");
await mongoose.disconnect();
