import express, { type Application, type Request, type Response } from "express"
import globalErrorHandler from "./middleware/error.middleware";
import { authRoute } from "./modules/auth/auth.route";
import { eventRouter } from "./modules/event/event.route";
import { bookingRouter } from "./modules/booking/booking.route";

const app : Application = express();
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

app.get("/", (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: "EventHive API is running successfully!",
    });
});

app.use("/api/v1/auth",authRoute);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

app.use((req: Request , res: Response)=>{
    res.status(404).json({
        success: false,
        message: "Route Not found"
    })
})

app.use(globalErrorHandler);
export default app;