import tokenBlackListModel from "../models/blacklist.model.js";
import userModel from "../models/user.model.js";
import jwt from "jsonwebtoken";


export async function authMiddleware(req, res, next) {
    const token = req.cookies.token || req.headers.authorization?.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized: Token is missing"
        })
    }

    const isBlackListed = await tokenBlackListModel.findOne({ token });

    if (isBlackListed) {
        return res.status(401).json({
            message: "UnAuthorized access, token is Invalid"
        })
    }
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await userModel.findById(decoded.userId);
        if (!user) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized: User not found"
            });
        }
        req.user = user;
        return next();
    }
    catch (error) {
        return res.status(401).json({
            success: false,
            message: "Unauthorized: Invalid token"
        })
    }
};

export async function authSystemUserMiddleware(req, res, next) {
    const token = req.cookies.token || req.headers.authorization?.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            message: "Unauthorized access,token is missing"
        })
    }
      const isBlackListed = await tokenBlackListModel.findOne({ token });

    if (isBlackListed) {
        return res.status(401).json({
            message: "UnAuthorized access, token is Invalid"
        })
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        const user = await userModel.findById(decoded.userId).select("+systemUser");

        if (!user) {
            return res.status(401).json({
                message: "Unauthorized: User not found"
            })
        }
        if (!user.systemUser) {
            return res.status(403).json({
                message: "Forbidden access,not a system user"
            })
        };
        req.user = user;
        return next();
    }
    catch (error) {
        return res.status(401).json({
            message: "Unauthorized access, token is Invalid"
        })
    }

}