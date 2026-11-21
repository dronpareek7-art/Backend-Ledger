import mongoose from "mongoose";

export async function ConnectDb() {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("Database was connected")
    }
    catch (error) {
        console.error("Error:", error.message);
        throw error;

    }

}
