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
        total_seats == null ||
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
    if (!Number(id) || Number(id) < 1) {
        throw new AppError(400, "Invalid event ID.");
    }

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

const updateEventIntoDB = async (
    payload: Partial<IEvent>,
    id: string,
    organizerId: number,
) => {
    if (!Number(id) || Number(id) < 1) {
        throw new AppError(400, "Invalid event ID.");
    }

    const event = await pool.query(`SELECT * FROM events WHERE id = $1`, [id]);

    if (event.rowCount === 0) {
        throw new AppError(404, "No event found with this ID.");
    }

    const existingEvent = event.rows[0];

    if (existingEvent.organizer_id !== organizerId) {
        throw new AppError(403, "You can only update events that you created.");
    }

    if (!payload || Object.keys(payload).length === 0) {
        throw new AppError(400, "Please provide at least one field to update.");
    }

    const { title, description, category, date, location, total_seats, price } =
        payload;

    if (price != null && price < 0) {
        throw new AppError(400, "Ticket price cannot be negative.");
    }
    let available_seats = null;
    if (total_seats != null) {
        if (total_seats <= 0) {
            throw new AppError(400, "Total seats must be at least 1.");
        }

        const soldTickets =
            existingEvent.total_seats - existingEvent.available_seats;
        available_seats = total_seats - soldTickets;

        if (available_seats < 0) {
            throw new AppError(
                400,
                "New total seats cannot be less than the tickets already sold.",
            );
        }
    }
    const updateEvent = await pool.query(
        `
    UPDATE events SET
    title =COALESCE($1, title),
    description =COALESCE($2, description),
    category =COALESCE($3, category),
    date =COALESCE($4, date),
    location =COALESCE($5, location),
    total_seats =COALESCE($6, total_seats),
    available_seats =COALESCE($7, available_seats),
    price =COALESCE($8, price),
    updated_at = NOW()
    WHERE id = $9 RETURNING *
    `,
        [
            title ?? null,
            description ?? null,
            category ?? null,
            date ?? null,
            location ?? null,
            total_seats ?? null,
            available_seats,
            price ?? null,
            id,
        ],
    );

    return updateEvent.rows[0];
};

const deleteEventFromDB = async (id: string, organizerId: number) => {
    if (!Number(id) || Number(id) < 1) {
        throw new AppError(400, "Invalid event ID.");
    }

    const event = await pool.query(`SELECT * FROM events WHERE id = $1`, [id]);

    if (event.rowCount === 0) {
        throw new AppError(404, "No event found with this ID.");
    }

    const existingEvent = event.rows[0];

    if (existingEvent.organizer_id !== organizerId) {
        throw new AppError(403, "You can only delete events that you created.");
    }

    const bookings = await pool.query(`SELECT id FROM bookings WHERE event_id = $1 AND status ='confirmed'`, [id]);

    if (bookings.rowCount !== 0) {
        throw new AppError(400, "This event cannot be deleted because it has confirmed bookings.")
    }

    await pool.query(`DELETE FROM bookings WHERE event_id = $1 AND status = 'cancelled'`, [id]);

    await pool.query(`DELETE FROM events WHERE id = $1`, [id]);

    return null;
};

export const eventService = {
    createEventIntoDB,
    getAllEventsFromDB,
    getSingleEventFromDB,
    updateEventIntoDB,
    deleteEventFromDB
};
