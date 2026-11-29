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
    !total_seats ||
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


export  const eventService = {
    createEventIntoDB
}