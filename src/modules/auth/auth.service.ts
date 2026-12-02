import bcrypt from "bcryptjs";
import { pool } from "../../config/db";
import AppError from "../../utils/apperror";
import type { ILogin, ISignup } from "./auth.interface";
import jwt from "jsonwebtoken";
import config from "../../config/env";

const signupUserIntoDB = async (payload: ISignup) => {
  
  const { name, email, password, role } = payload || {};

  if (!name) {
    throw new AppError(400, "Name is required");
  }

  if (!email) {
    throw new AppError(400, "Email is required");
  }

  const emailPattern = /^[a-zA-Z0-9._+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z]{2,})+$/;

  if (!emailPattern.test(email.trim())) {
    throw new AppError(400, "Please provide a valid email address");
  }

  if (!password) {
    throw new AppError(400, "Password is required");
  }

  if (role !== undefined && !["attendee", "organizer"].includes(role)) {
    throw new AppError(400, "Role must be either attendee or organizer");
  }

  const existingUser = await pool.query("SELECT * FROM users WHERE email=$1", [
    email,
  ]);
  if (existingUser.rows[0]) {
    throw new AppError(409, "Your email is already registered");
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `INSERT INTO users(name,email,password,role)
    VALUES($1,$2,$3,COALESCE($4,'attendee')) RETURNING *
    `,
    [name, email, hashedPassword, role],
  );

  delete result.rows[0].password;
  return result.rows[0];
};

const loginUserIntoDB = async (payload: ILogin) => {
  const { email, password } = payload || {};

  if (!email) {
    throw new AppError(400, "Email is required");
  }
  if (!password) {
    throw new AppError(400, "Password is required");
  }
  const user = await pool.query(`SELECT * FROM users WHERE email=$1`, [email]);
  if (!user.rows[0]) {
    throw new AppError(401, "Invalid email or password");
  }

  const matchPassword = await bcrypt.compare(password, user.rows[0].password);
  if (!matchPassword) {
    throw new AppError(401, "Invalid email or password");
  }

  const userInfo = user.rows[0];
  const jwtPayload = {
    id: userInfo.id,
    role: userInfo.role,
  };

  const token = jwt.sign(jwtPayload, config.jwt_secret, {
    expiresIn: config.jwt_expires_in as jwt.SignOptions["expiresIn"],
  });

  return {
    token,
    user: {
      id: userInfo.id,
      name: userInfo.name,
      email: userInfo.email,
      role: userInfo.role,
    },
  };
};

export const authService = {
  signupUserIntoDB,
  loginUserIntoDB,
};