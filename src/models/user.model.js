import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema({
    email: {
        type: String,
        required: [true, "Email is required for creating a user"],
        unique: [true, "Email is already exist"],
        trim: true,
        lowercase: true,
        match: [
            /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
            'Please enter a valid email address'
        ]
    },
    name: {
        type: String,
        required: [true, "name is required for creating a Account"],
    },
    password: {
        type: String,
        required: [true, "password is required for creating an account"],
        minlength: [6, "password should be contain more than six characters"],
        select: false   //database ke ander jab koi query chalayenge toh password ko bina maange ye nahi aayega
    },
    isDemo: {
        type: Boolean,
        default: false
    },
    systemUser: {
        type: Boolean,
        default: false,
        immutable: true,
        select: false
    }
}, { timestamps: true });

userSchema.pre("save", async function () {
    if (!this.isModified("password")) {
        return
    };
    const hashedPassword = await bcrypt.hash(this.password, 10)
    this.password = hashedPassword;
    return
});

userSchema.methods.comparePassword = async function (password) {
    return await bcrypt.compare(password, this.password)  //boolean value 
}

const userModel = mongoose.model("user", userSchema);
export default userModel;