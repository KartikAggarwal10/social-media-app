import bcrypt from "bcryptjs";
import { connectDB } from "../../../lib/mongodb";

export async function POST(req) {
    let credentials;

    try {
        credentials = await req.json();
    } catch {
        return Response.json({
            success: false,
            error: "Invalid request body"
        }, { status: 400 });
    }

    const email = typeof credentials?.email === "string" ? credentials.email.trim() : "";
    const password = typeof credentials?.password === "string" ? credentials.password : "";

    if (!email || !password) {
        return Response.json({
            success: false,
            error: "Email and password are required"
        }, { status: 400 });
    }

    try {
        const db = await connectDB();
        const users = db.collection("users");
        const user = await users.findOne({ email });

        if (!user || typeof user.password !== "string") {
            return Response.json({
                success: false,
                error: "Invalid email or password"
            }, { status: 401 });
        }

        const storedPassword = user.password;
        const isBcryptHash = /^\$2[aby]\$\d{2}\$/.test(storedPassword);
        let passwordIsValid = false;

        if (isBcryptHash) {
            passwordIsValid = await bcrypt.compare(password, storedPassword);
        } else if (storedPassword === password) {
            const hashedPassword = await bcrypt.hash(password, 15);
            const upgrade = await users.updateOne(
                { _id: user._id, password: storedPassword },
                { $set: { password: hashedPassword } }
            );
            if (upgrade.modifiedCount === 1) {
                passwordIsValid = true;
            } else {
                const updatedUser = await users.findOne(
                    { _id: user._id },
                    { projection: { password: 1 } }
                );
                passwordIsValid = Boolean(
                    updatedUser?.password &&
                    await bcrypt.compare(password, updatedUser.password)
                );
            }
        }

        if (!passwordIsValid) {
            return Response.json({
                success: false,
                error: "Invalid email or password"
            }, { status: 401 });
        }

        return Response.json({
            success: true,
            id: user.userId
        });
    } catch (error) {
        console.error("Login error:", error);

        return Response.json({
            success: false,
            error: "Unable to process login"
        }, { status: 500 });
    }
}
