import express, { type Application, type Request, type Response } from "express"
import globalErrorHandler from "./middleware/error.middleware";
import { authRoute } from "./modules/auth/auth.route";
import { eventRouter } from "./modules/event/event.route";

const app : Application = express();
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1/auth",authRoute);
app.use("/api/v1/events", eventRouter);

app.get("/", (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: "EventHive API is running successfully!",
    });
});

app.use(globalErrorHandler);
export default app;