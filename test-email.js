import dotenv from "dotenv";
dotenv.config();

import { transporter, sendEmail } from "./src/services/email.service.js";

try {
    await transporter.verify();

    console.log("Gmail SMTP authentication successful!");

    await sendEmail(
        "dronapareek@ishivax.in",
        "Backend Ledger Test",
        "This is a test email from Node.js.",
        "<h2>Backend Ledger</h2><p>Nodemailer is working!</p>"
    );

    console.log("Test completed successfully.");

    console.log("EMAIL_USER exists:", Boolean(process.env.EMAIL_USER));
    console.log("EMAIL_PASS exists:", Boolean(process.env.EMAIL_PASS));
    console.log("EMAIL_PASS length:", process.env.EMAIL_PASS?.length);

} catch (error) {
    console.error("Test failed:", error.message);
}