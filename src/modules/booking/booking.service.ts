import { pool } from "../../config/db";
import AppError from "../../utils/apperror";
import type { IBooking } from "./booking.interface";

const createBookingIntoDB = async (payload: IBooking, attendeeId: number) => {
    const { event_id, tickets_booked } = payload || {};

    if (!event_id || tickets_booked == null) {
        throw new AppError(400, "Event ID and tickets booked are required.")
    }
    if (!Number.isInteger(Number(event_id)) || Number(event_id) < 1) {
        throw new AppError(400, "Invalid event ID.");
    }

    if (!Number.isInteger(Number(tickets_booked)) || Number(tickets_booked) < 1) {
        throw new AppError(400, "Tickets booked must be at least 1.")
    }

    const result = await pool.query(`SELECT * FROM events WHERE id = $1`, [event_id]);

    if (result.rowCount === 0) {
        throw new AppError(404, "No event found with this ID.");
    }
    const existingEvent = result.rows[0];

    if (existingEvent.organizer_id === attendeeId) {
        throw new AppError(403, "Organizers cannot book tickets for their own events.");
    }
    if (new Date(existingEvent.date) < new Date()) {
        throw new AppError(400, "Cannot book tickets for an event that has already passed.");
    }
    if (existingEvent.available_seats < tickets_booked) {
        throw new AppError(400, "The all seats are booked already");
    }

    const totalPrice = Number(existingEvent.price) * tickets_booked;

    await pool.query(`
        UPDATE events
        SET available_seats = available_seats - $1,
        updated_at = NOW()
        WHERE id = $2`,
        [tickets_booked, event_id]
    )

    const newBooking = await pool.query(
        `INSERT INTO bookings(event_id, attendee_id, tickets_booked, total_price, status)
         VALUES ($1, $2, $3, $4, 'confirmed')RETURNING *`,
        [event_id, attendeeId, tickets_booked, totalPrice]
    );

    return newBooking.rows[0];
}

const getMyBookingsFromDB = async (attendeeId: number) => {
    const bookings = await pool.query(`
        SELECT
        bookings.id,
        bookings.tickets_booked,
        bookings.total_price,
        bookings.status,
        bookings.created_at,
        events.id AS event_id,
        events.title AS event_title,
        events.date AS event_date,
        events.location AS event_location

        FROM bookings
        JOIN events ON bookings.event_id = events.id
        WHERE bookings.attendee_id = $1
        ORDER BY bookings.created_at DESC
        `, [attendeeId]);

    return bookings.rows.map((booking) => ({
        id: booking.id,
        event: {
            id: booking.event_id,
            title: booking.event_title,
            date: booking.event_date,
            location: booking.event_location
        },
        tickets_booked: booking.tickets_booked,
        total_price: booking.total_price,
        status: booking.status,
        created_at: booking.created_at
    }));
}


const cancelBookingIntoDB = async(id: string, attendeeId: number)=>{
  if (!Number.isInteger(Number(id)) || Number(id) < 1) {
        throw new AppError(400, "Invalid booking ID.");
    }
     const result = await pool.query(`SELECT * FROM bookings WHERE id = $1`, [id]);

    if (result.rowCount === 0) {
        throw new AppError(404, "No bookings found with this ID.");
    }

    const existingBooking = result.rows[0];

    if (existingBooking.attendee_id !== attendeeId) {
        throw new AppError(403, "You can only cancel your own booking events.");
    }

    if (existingBooking.status === "cancelled") {
        throw new AppError(409,"This booking is already cancelled.");
    }

    const event = await pool.query(`SELECT date FROM events WHERE id = $1`,
        [existingBooking.event_id]
    );

    if (event.rowCount && new Date(event.rows[0].date) < new Date()) {
        throw new AppError(400, "A booking cannot be cancelled after the event has started.")
    }

    const cancelledBooking = await pool.query(`
        UPDATE bookings
        SET status = 'cancelled',
        updated_at = NOW()
        WHERE id = $1 RETURNING *
        `,[id]);

    await pool.query(`
        UPDATE events
        SET available_seats = available_seats + $1,
        updated_at = NOW()
        WHERE id = $2
        `,[existingBooking.tickets_booked, existingBooking.event_id]);


        return cancelledBooking.rows[0];
}


export const bookingService ={
    createBookingIntoDB,
    getMyBookingsFromDB,
    cancelBookingIntoDB
}