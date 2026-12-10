import { Request } from "express";
import rateLimit from "express-rate-limit";

export const ticketCreateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  keyGenerator: (req: Request) => req.user?.id || req.ip || "unknown",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many tickets created, please try again later.",
  },
});

export const messageCreateLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 30,
  keyGenerator: (req: Request) => req.user?.id || req.ip || "unknown",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many messages sent, please try again later.",
  },
});

export const attachmentSignLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 30,
  keyGenerator: (req: Request) => req.user?.id || req.ip || "unknown",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many attachment upload requests, please try again later.",
  },
});

// The public (signed-out) help form: no account to count against, so one limit per address and one for the whole
// form, so a swarm of addresses cannot flood the support inbox either.
export const publicTicketIpLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  keyGenerator: (req: Request) => req.ip || "unknown",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many requests, please try again later.",
  },
});

export const publicTicketGlobalLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 50,
  keyGenerator: () => "public-ticket-global",
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "Too many requests, please try again later.",
  },
});
