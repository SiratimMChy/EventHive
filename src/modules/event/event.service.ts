import { pool } from "../../config/db";
import AppError from "../../utils/apperror";
import type { IEvent } from "./event.interface";

const createEventIntoDB = async (payload: IEvent, organizerId: number) => {
    const { title, description, category, date, location, total_seats, price } =
        payload || {};
    if (
        !title ||
        !description ||
        !category ||
        !date ||
        !location ||
        !total_seats == null ||
        price == null
    ) {
        throw new AppError(400, "All fields are required!!!");
    }
    if (total_seats <= 0 || price < 0) {
        throw new AppError(
            400,
            "Total seats must be at least 1 and price cannot be negative.",
        );
    }
    const result = await pool.query(
        `
    INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
    VALUES($1, $2, $3, $4, $5, $6, $6, $7, $8) RETURNING *`,
        [
            title,
            description,
            category,
            date,
            location,
            total_seats,
            price,
            organizerId,
        ],
    );

    return result.rows[0];
};

const getAllEventsFromDB = async (search?: string) => {
    if (search) {
        const result = await pool.query(
            `
        SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1 ORDER BY created_at DESC
        `,
            [`%${search}%`],
        );
        return result.rows;
    }
    const result = await pool.query(
        `SELECT * FROM events ORDER BY created_at DESC`,
    );
    return result.rows;
};

const getSingleEventFromDB = async (id: string) => {

    const result = await pool.query(
        `
        SELECT * FROM events WHERE id = $1`,
        [id],
    );
    if (result.rowCount === 0) {
        throw new AppError(404, "No event found with this ID.");
    }
    const organizer = await pool.query(
        `
        SELECT id, name, email FROM users WHERE id = $1`,
        [result.rows[0].organizer_id],
    );

    return {
        ...result.rows[0],
        organizer: organizer.rows[0],
    };
};

export const eventService = {
    createEventIntoDB,
    getAllEventsFromDB,
    getSingleEventFromDB
};
