import app from "./src/app.js";
import { ConnectDb } from "./src/config/db.js";
import dotenv from "dotenv";
dotenv.config();
const PORT = 4000;

async function StartServer() {
    try {
        await ConnectDb();
        app.listen(PORT, () => {
            console.log(`Server is started on ${PORT}`)
        })
    } catch (error) {
        console.error("Server startup failed:", error.message);
        process.exit(1);
    }
}
StartServer();

