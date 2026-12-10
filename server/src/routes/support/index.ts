import { Router } from "express";
import publicTicketCreateRouter from "./publicTicketCreate.js";
import attachmentsRouter from "./attachments.js";
import ticketsRouter from "./tickets.js";
import ticketActionsRouter from "./ticketActions.js";

const router = Router();

// First: the signed-out help form has no auth middleware in front of it
router.use(publicTicketCreateRouter);
router.use(attachmentsRouter);
router.use(ticketsRouter);
router.use(ticketActionsRouter);

export default router;
