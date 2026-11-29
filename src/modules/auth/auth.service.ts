import { pool } from "../../config/db";
import AppError from "../../utils/apperror";
import type { ISignup } from "./auth.interface";

const signupUserIntoDB = async (payload: ISignup) => {
    const { name, email, password, role } = payload;

    if (!name) {
        throw new AppError(400, "Name is required")
    }
    if (!email) {
        throw new AppError(400, "Email is required")
    }
    if (!password) {
        throw new AppError(400, "Password is required")
    }
    if (role && !['attendee', 'organizer'].includes(role)) {
        throw new AppError(400, "Role must be either attendee or organizer")
    }
    const existingUser = await pool.query('SELECT * FROM users WHERE email=$1', [email])
    if (existingUser.rows[0]) {
        throw new AppError(409, "Your email is already registered");
    }
};

export const authService = {
    signupUserIntoDB
}


