# EventHive: Event & Ticket Booking Platform

EventHive is a backend API built for managing community events and ticket bookings. Organizers can post events, update seat capacity, and manage their listings, while attendees can search for events, book available seats, check their booking history, and cancel reservations when needed.

> **Live API:** [eventhive-ashy.vercel.app](https://eventhive-ashy.vercel.app)

---

## Tech Stack

| Technology | What it does here |
| :--- | :--- |
| Node.js | Runs the server |
| TypeScript (`strict: true`) | Adds type safety across the codebase |
| Express 5 | Handles routing, requests, and error middleware |
| PostgreSQL (`pg` Pool) | Stores users, events, and bookings with parameterized SQL |
| `jsonwebtoken` | Creates and verifies login tokens |
| `bcryptjs` | Hashes user passwords before saving |
| `tsup` | Bundles the project for production |

---

## Features

- **Authentication & Role Access:** User registration and login with `bcryptjs` password hashing and JWT tokens, giving `attendee` and `organizer` accounts separate permissions.
- **Event Management:** Organizers can create, update, and delete their own events. Changing `total_seats` updates `available_seats` based on confirmed bookings, and events with active bookings cannot be deleted.
- **Public Event Listing & Search:** Anyone can browse events sorted from newest to oldest, view organizer details on a single event, and search by keyword across titles and descriptions.
- **Ticket Booking & Pricing:** Authenticated users can book tickets for upcoming events with seat availability checks, automatic `total_price` calculation, and restrictions preventing organizers from booking their own events.
- **Booking History & Cancellation:** Users can view their booking history with event info and cancel upcoming bookings to restore seats back to the event.
- **Database Integrity & Error Handling:** Built with parameterized `pg` queries, PostgreSQL constraints (`CHECK`, `UNIQUE`, foreign keys), and centralized error-handling middleware utilizing a custom `AppError` class.

---

## Folder Structure

The codebase is organized by feature (`auth`, `event`, and `booking`), where each module separates its routes, controllers, and service logic:

```text
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vercel.json
├── .env.example
└── src/
    ├── app.ts
    ├── server.ts
    ├── config/
    │   ├── db.ts
    │   └── env.ts
    ├── middleware/
    │   ├── auth.middleware.ts
    │   └── error.middleware.ts
    ├── types/
    │   ├── express.d.ts
    │   └── index.ts
    ├── utils/
    │   ├── apperror.ts
    │   └── sendresponse.ts
    └── modules/
        ├── auth/
        ├── event/
        └── booking/
```

---

## Getting Started Locally

1. Clone the repository and open the project folder:
   ```bash
   git clone https://github.com/SiratimMChy/EventHive.git
   cd EventHive
   ```

2. Install the dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the root directory using `.env.example` as a reference:
   ```env
   PORT=8000
   DATABASE_URL=postgresql://user:password@localhost:5432/eventhive
   JWT_SECRET=your_jwt_secret
   JWT_EXPIRES_IN=7d
   ```

4. Run the app:
   ```bash
   # development
   npm run dev

   # production
   npm run build
   npm start
   ```

Once the server starts, `initDB()` automatically sets up the `users`, `events`, and `bookings` tables in PostgreSQL if they are not already created.

---

## How Access & Roles Work

Any protected route looks for a JWT in the `Authorization` header. You can pass it either as `Bearer <token>` or just `<token>`.

- **Attendee:** can browse and search events, book tickets, see their own booking history, and cancel their own bookings.
- **Organizer:** can do everything an attendee does (except booking tickets for their own events), plus create, edit, and delete the events they own.

---

## API Endpoints

Base path: `/api/v1`

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | Health check |
| `POST` | `/api/v1/auth/signup` | Public | Register a new user |
| `POST` | `/api/v1/auth/login` | Public | Login and get JWT token |
| `POST` | `/api/v1/events` | Organizer | Create a new event |
| `GET` | `/api/v1/events` | Public | Get all events (supports `?search=`) |
| `GET` | `/api/v1/events/:id` | Public | Get single event with organizer info |
| `PATCH` | `/api/v1/events/:id` | Organizer (Owner) | Update event details and seats |
| `DELETE` | `/api/v1/events/:id` | Organizer (Owner) | Delete event (if no confirmed bookings) |
| `POST` | `/api/v1/bookings` | Authenticated | Book tickets for an event |
| `GET` | `/api/v1/bookings` | Authenticated | Get logged-in user's bookings |
| `PATCH` | `/api/v1/bookings/:id/cancel` | Booking Owner | Cancel a booking and restore seats |

### Health Check
- `GET /` (Public)  
  Returns `{ "success": true, "message": "EventHive API is running successfully!" }`.

---

### Auth

#### 1. Signup
- **Endpoint:** `POST /api/v1/auth/signup`
- **Access:** Public
- **Body:** (`role` is optional and defaults to `attendee`; accepts `attendee` or `organizer`)
  ```json
  {
    "name": "Sarah Connor",
    "email": "sarah@eventhive.com",
    "password": "securePassword123",
    "role": "organizer"
  }
  ```
- **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "id": 1,
      "name": "Sarah Connor",
      "email": "sarah@eventhive.com",
      "role": "organizer",
      "created_at": "2026-11-15T09:00:00.000Z",
      "updated_at": "2026-11-15T09:00:00.000Z"
    }
  }
  ```
- **Errors:** `400` validation error, `409` email already exists

#### 2. Login
- **Endpoint:** `POST /api/v1/auth/login`
- **Access:** Public
- **Body:**
  ```json
  {
    "email": "sarah@eventhive.com",
    "password": "securePassword123"
  }
  ```
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com",
        "role": "organizer"
      }
    }
  }
  ```
- **Errors:** `400` validation error, `401` invalid email or password

---

### Events

#### 3. Create Event
- **Endpoint:** `POST /api/v1/events`
- **Access:** `organizer`
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
  ```json
  {
    "title": "TypeScript Advanced Architecture",
    "description": "Deep dive into enterprise TS patterns and modular design.",
    "category": "tech",
    "date": "2026-12-10T10:00:00.000Z",
    "location": "Dhaka Tech Hub",
    "total_seats": 50,
    "price": 1500.00
  }
  ```
- **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Event created successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  }
  ```
- **Errors:** `400` validation error, `401` unauthorized, `403` forbidden (not an organizer)

#### 4. Get All Events
- **Endpoint:** `GET /api/v1/events` (optional query: `?search=TypeScript`)
- **Access:** Public
- **Notes:** Filters `title` or `description` using case-insensitive `ILIKE` when `search` is provided, ordered by `created_at` descending.
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Events retrieved successfully",
    "data": [
      {
        "id": 1,
        "title": "TypeScript Advanced Architecture",
        "description": "Deep dive into enterprise TS patterns and modular design.",
        "category": "tech",
        "date": "2026-12-10T10:00:00.000Z",
        "location": "Dhaka Tech Hub",
        "total_seats": 50,
        "available_seats": 50,
        "price": "1500.00",
        "organizer_id": 1,
        "created_at": "2026-11-15T10:30:00.000Z",
        "updated_at": "2026-11-15T10:30:00.000Z"
      }
    ]
  }
  ```

#### 5. Get Single Event
- **Endpoint:** `GET /api/v1/events/:id`
- **Access:** Public
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event retrieved successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Advanced Architecture",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 50,
      "available_seats": 50,
      "price": "1500.00",
      "organizer_id": 1,
      "organizer": {
        "id": 1,
        "name": "Sarah Connor",
        "email": "sarah@eventhive.com"
      },
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T10:30:00.000Z"
    }
  }
  ```
- **Errors:** `400` invalid id, `404` event not found

#### 6. Update Event
- **Endpoint:** `PATCH /api/v1/events/:id`
- **Access:** `organizer` (owner of the event)
- **Headers:** `Authorization: Bearer <token>`
- **Body:** At least one of `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.
  ```json
  {
    "title": "TypeScript Masterclass",
    "total_seats": 60
  }
  ```
- **Notes:** If `total_seats` changes, `available_seats` is recalculated as `new_total_seats - sold_confirmed_tickets`. Updating `total_seats` below already sold tickets returns `400`.
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event updated successfully",
    "data": {
      "id": 1,
      "title": "TypeScript Masterclass",
      "description": "Deep dive into enterprise TS patterns and modular design.",
      "category": "tech",
      "date": "2026-12-10T10:00:00.000Z",
      "location": "Dhaka Tech Hub",
      "total_seats": 60,
      "available_seats": 60,
      "price": "1500.00",
      "organizer_id": 1,
      "created_at": "2026-11-15T10:30:00.000Z",
      "updated_at": "2026-11-15T11:00:00.000Z"
    }
  }
  ```
- **Errors:** `400` invalid input / empty body / seats below sold, `401` unauthorized, `403` not owner, `404` event not found

#### 7. Delete Event
- **Endpoint:** `DELETE /api/v1/events/:id`
- **Access:** `organizer` (owner of the event)
- **Headers:** `Authorization: Bearer <token>`
- **Notes:** Cannot delete an event that has `confirmed` bookings (`400`). Any `cancelled` bookings for that event are deleted along with it.
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Event deleted successfully",
    "data": null
  }
  ```
- **Errors:** `400` event has confirmed bookings, `401` unauthorized, `403` not owner, `404` event not found

---

### Bookings

#### 8. Book Tickets
- **Endpoint:** `POST /api/v1/bookings`
- **Access:** `attendee` or `organizer` (organizers cannot book their own events)
- **Headers:** `Authorization: Bearer <token>`
- **Body:**
  ```json
  {
    "event_id": 1,
    "tickets_booked": 2
  }
  ```
- **Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Tickets booked successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "confirmed",
      "created_at": "2026-11-15T11:15:00.000Z",
      "updated_at": "2026-11-15T11:15:00.000Z"
    }
  }
  ```
- **Errors:** `400` validation error / past event / insufficient seats, `401` unauthorized, `403` organizer booking own event, `404` event not found

#### 9. Get My Bookings
- **Endpoint:** `GET /api/v1/bookings`
- **Access:** Authenticated user (returns own bookings, newest first)
- **Headers:** `Authorization: Bearer <token>`
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Bookings retrieved successfully",
    "data": [
      {
        "id": 1,
        "event": {
          "id": 1,
          "title": "TypeScript Masterclass",
          "date": "2026-12-10T10:00:00.000Z",
          "location": "Dhaka Tech Hub"
        },
        "tickets_booked": 2,
        "total_price": "3000.00",
        "status": "confirmed",
        "created_at": "2026-11-15T11:15:00.000Z"
      }
    ]
  }
  ```
- **Errors:** `401` unauthorized

#### 10. Cancel Booking
- **Endpoint:** `PATCH /api/v1/bookings/:id/cancel`
- **Access:** Authenticated user (booking owner)
- **Headers:** `Authorization: Bearer <token>`
- **Notes:** Marks the booking as `cancelled` and returns `tickets_booked` back to the event's `available_seats`. Fails if the event has already passed (`400`) or the booking is already cancelled (`409`).
- **Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Booking cancelled successfully",
    "data": {
      "id": 1,
      "event_id": 1,
      "attendee_id": 2,
      "tickets_booked": 2,
      "total_price": "3000.00",
      "status": "cancelled",
      "created_at": "2026-11-15T11:15:00.000Z",
      "updated_at": "2026-11-15T12:00:00.000Z"
    }
  }
  ```
- **Errors:** `400` invalid id / event already passed, `401` unauthorized, `403` not booking owner, `404` booking not found, `409` already cancelled

---

## Error Format

Errors return a consistent JSON structure:

```json
{
  "success": false,
  "message": "Error message here"
}
```
