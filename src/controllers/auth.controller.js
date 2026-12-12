import tokenBlackListModel from "../models/blacklist.model.js";
import userModel from "../models/user.model.js";
import jwt from "jsonwebtoken";
// import { sendEmail } from "../services/email.service.js";


const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax"
};
const maxAge = 3 * 24 * 60 * 60 * 1000;

export async function register(req, res) {
    try {
        const { email, name, password } = req.body ?? {};
        if (typeof email !== "string" || typeof name !== "string" || !email || !name) {
            return res.status(400).json({
                message: "Name and email is required",
                success: false
            })
        }
        const isExists = await userModel.findOne({ email: email });

        if (isExists) {
            return res.status(422).json({
                message: "User is already Exists With Email",
                success: false
            })
        }
        const user = await userModel.create({
            email, password, name
        });

        // Send welcome email after successful registration
        // try {
        //     await sendEmail(
        //         user.email,
        //         "Welcome to Backend Ledger!",
        //         `Hello ${user.name}, welcome to Backend Ledger. Your account has been created successfully.`,
        //         `
        //     <div style="font-family: Arial, sans-serif; padding: 20px;">
        //         <h2>Welcome to Backend Ledger!</h2>
        //         <p>Hello ${user.name},</p>
        //         <p>Your account has been successfully created.</p>
        //         <p>Thank you for joining us!</p>
        //         <br/>
        //         <p>Regards,<br/>Backend Ledger Team</p>
        //     </div>
        // `
        //     );
        // } catch (emailError) {
        //     console.error("Welcome email failed:", emailError.message);
        // }

        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "3d" });
        res.cookie("token", token, { ...cookieOptions, maxAge });

        res.status(201).json({
            message: "User registered successfully",
            user: {
                _id: user._id,
                name: user.name,
                email: user.email
            },
            token
        })

    }
    catch (error) {
        console.error("Register User Error:", error);

        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Email already exists"
            });
        }

        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        return res.status(500).json({
            success: false,
            message: "Internal server error"
        });
    }
}

export async function login(req, res) {
    try {


        const { email, password } = req.body ?? {};

        if (typeof email !== "string" || typeof password !== "string" || !email || !password) {
            return res.status(400).json({
                success: false,
                message: "Email and password required"
            })
        }

        const user = await userModel.findOne({
            email: email.trim().toLowerCase()
        }).select("+password");

        if (!user) {
            return res.status(401).json({
                message: "Email or password is Invalid"
            })
        }

        const isValidPassword = await user.comparePassword(password);
        if (!isValidPassword) {
            return res.status(401).json({
                message: "Email or password is Invalid"
            })
        }
        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "3d" });

        res.cookie("token", token, { ...cookieOptions, maxAge });

        res.status(200).json({
            message: "User login Successfully",
            success: true,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email
            },
            token
        })
    }
    catch (error) {
        console.error("Login User Error:", error.message);

        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        })
    }
}

export async function userLogOutController(req, res) {
    try {
        const token = req.cookies.token || req.headers.authorization?.split(" ")[1];

        if (token) {
            // upsert: logging out twice with the same token must not fail
            await tokenBlackListModel.updateOne({ token }, { token }, { upsert: true });
        }
        res.clearCookie("token", cookieOptions);

        return res.status(200).json({
            success: true,
            message: "User Logged Out Successfully"
        })
    } catch (error) {
        console.error("Logout Error:", error.message);
        return res.status(500).json({
            success: false,
            message: "Internal Server Error"
        })
    }
}
