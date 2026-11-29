import type { NextFunction, Request, Response } from "express";
import AppError from "../utils/apperror";

const globalErrorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  let statusCode = err.status || 500;
  let message = "Internal Server Error";
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors
    })
  }
  res.status(statusCode).json({
    success: false,
    message: message,
  });
};

export default globalErrorHandler;

