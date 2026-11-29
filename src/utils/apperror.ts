import type { TError } from "../types";

class AppError extends Error {
    statusCode: number;
    errors?: TError[];

    constructor(statusCode: number, message: string, errors?: TError[]) {
        super(message);
        this.statusCode = statusCode;
        this.errors=errors;
    }
}

export default AppError;