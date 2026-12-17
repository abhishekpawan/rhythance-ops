import express from "express";
import registerRouter from "./auth.register.js";
import sessionRouter from "./auth.session.js";
import passwordRouter from "./auth.password.js";
import welcomeMailRouter from "./auth.welcomeMail.js";
import reminderRouter from "./auth.reminder.js";

// The routes of /api/auth that are mounted here, in the order they had in one file: sign-up, logout, reset and update
// password, resend verification, me, the welcome e-mails, the first-login reminder. (The sign-in, phone, code,
// onboarding and lookup routes have their own files, mounted by index.ts.)
const router = express.Router();

router.use(registerRouter);
router.use(sessionRouter);
router.use(passwordRouter);
router.use(welcomeMailRouter);
router.use(reminderRouter);

export default router;
