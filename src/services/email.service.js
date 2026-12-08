
// import "dotenv/config";
// import nodemailer from "nodemailer";


// export const transporter = nodemailer.createTransport({
//   host: "smtp.gmail.com",
//   port: 587,
//   secure: false,
//   requireTLS: true,
//   auth: {
//     type: "OAuth2",
//     user: process.env.EMAIL_USER,
//     clientId: process.env.CLIENT_ID,
//     clientSecret: process.env.CLIENT_SECRET,
//     refreshToken: process.env.REFRESH_TOKEN,
//   },
// });

// transporter.verify((error) => {
//   if (error) {
//     console.error("Error connecting to email server:", {
//       message: error.message,
//       code: error.code,
//       command: error.command,
//       responseCode: error.responseCode,
//       response: error.response,
//     });
//   } else {
//     console.log("Email server is ready to send messages");
//   }
// });

// export const sendEmail = async (to, subject, text, html) => {
//   const info = await transporter.sendMail({
//     from: process.env.EMAIL_USER,
//     to,
//     subject,
//     text,
//     html,
//   });

//   console.log("Message sent: %s", info.messageId);
//   return info;
// };
