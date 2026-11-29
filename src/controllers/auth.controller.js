import userModel from "../models/user.model.js";
import jwt from "jsonwebtoken";


export async function register(req, res) {
    try {
        const { email, name, password } = req.body;
        if (!email || !name) {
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

        const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "3d" });
        res.cookie("token", token);

        res.status(201).json({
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