import express from "express";
import listRouter from "./user.list.js";
import managerRouter from "./user.manager.js";
import rolesRouter from "./user.roles.js";
import inviteRouter from "./user.invite.js";
import resendRouter from "./user.resend.js";

// /api/users: the six routes in the order they had in one file (list, one user, manager, roles, invite recruiter,
// resend invitation).
const router = express.Router();

router.use(listRouter);
router.use(managerRouter);
router.use(rolesRouter);
router.use(inviteRouter);
router.use(resendRouter);

export default router;
