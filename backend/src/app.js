import cors from "cors";
import express from "express";
import morgan from "morgan";
import authRoutes from "./routes/auth.js";
import batchRoutes from "./routes/batches.js";
import sessionRoutes from "./routes/sessions.js";
import attendanceRoutes from "./routes/attendance.js";
import institutionRoutes from "./routes/institutions.js";
import programmeRoutes from "./routes/programme.js";
import { env } from "./config/env.js";
import { ensureAuthenticated, attachCurrentUser, requireRegisteredUser, allowRoles } from "./middleware/auth.js";
import { errorHandler } from "./middleware/error-handler.js";

export const app = express();

app.use(cors({ origin: env.FRONTEND_URL, credentials: true }));
app.use(express.json());
app.use(morgan("dev"));

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRoutes);
app.use(
  "/batches",
  ensureAuthenticated,
  attachCurrentUser,
  requireRegisteredUser,
  (req, res, next) => {
    if (req.method === "POST" && req.path === "/") {
      return allowRoles("TRAINER", "INSTITUTION")(req, res, next);
    }
    if (req.method === "POST" && req.path.endsWith("/invite")) {
      return allowRoles("TRAINER", "INSTITUTION")(req, res, next);
    }
    if (req.method === "POST" && req.path.endsWith("/join")) {
      return allowRoles("STUDENT")(req, res, next);
    }
    if (req.method === "GET" && req.path.endsWith("/summary")) {
      return allowRoles("INSTITUTION")(req, res, next);
    }
    next();
  },
  batchRoutes
);
app.use(
  "/sessions",
  ensureAuthenticated,
  attachCurrentUser,
  requireRegisteredUser,
  (req, res, next) => {
    if (req.method === "POST") {
      return allowRoles("TRAINER")(req, res, next);
    }
    if (req.method === "GET" && req.path.endsWith("/attendance")) {
      return allowRoles("TRAINER")(req, res, next);
    }
    next();
  },
  sessionRoutes
);
app.use(
  "/attendance",
  ensureAuthenticated,
  attachCurrentUser,
  requireRegisteredUser,
  allowRoles("STUDENT"),
  attendanceRoutes
);
app.use(
  "/institutions",
  ensureAuthenticated,
  attachCurrentUser,
  requireRegisteredUser,
  (req, res, next) => {
    if (req.method === "GET" && req.path.endsWith("/summary")) {
      return allowRoles("PROGRAMME_MANAGER")(req, res, next);
    }
    if (req.method === "GET" && req.path === "/mine/overview") {
      return allowRoles("INSTITUTION")(req, res, next);
    }
    next();
  },
  institutionRoutes
);
app.use(
  "/programme",
  ensureAuthenticated,
  attachCurrentUser,
  requireRegisteredUser,
  allowRoles("PROGRAMME_MANAGER", "MONITORING_OFFICER"),
  programmeRoutes
);

app.use(errorHandler);
