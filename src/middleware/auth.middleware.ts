import type { NextFunction, Request, Response } from "express";
import type { Role } from "../types";
import AppError from "../utils/apperror";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env";
import { pool } from "../config/db";

const auth = (...roles: Role[]) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      let authToken = req.headers.authorization;

      if (authToken && authToken.startsWith("Bearer ")) {
        authToken = authToken.split(" ")[1];
      }

      if (!authToken) {
        throw new AppError(401, "You are not authorized!!");
      }

      const decode = jwt.verify(authToken, config.jwt_secret) as JwtPayload;

      const authUser = await pool.query(`SELECT * FROM users WHERE id=$1`, [
        decode.id,
      ]);

      if (authUser.rowCount === 0) {
        throw new AppError(401, "User not found!!");
      }

      if (roles.length && !roles.includes(authUser.rows[0].role)) {
        throw new AppError(403, "Forbidden! Access denied. ");
      }

      req.user = {
        id: authUser.rows[0].id,
        role: authUser.rows[0].role,
      };

      next();

    } catch (error) {
      next(error)
    }
  };
};

export default auth;
