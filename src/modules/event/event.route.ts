import { Router } from "express";
import auth from "../../middleware/auth.middleware";
import { USER_ROLE } from "../../types";
import { eventController } from "./event.controller";

const router = Router();

router.post("/",auth(USER_ROLE.organizer),eventController.createEvent);



export const eventRouter = router;