import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";

export function ensureAuthenticated(req, res, next) {
  const header = req.header("authorization");
  if (!header?.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const token = header.slice("Bearer ".length);

  try {
    req.auth = jwt.verify(token, env.JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

export async function attachCurrentUser(req, _res, next) {
  if (!req.auth?.sub) {
    return next();
  }

  req.currentUser = await prisma.user.findUnique({
    where: { id: req.auth.sub },
    include: { institution: true },
  });

  next();
}

export function requireRegisteredUser(req, res, next) {
  if (!req.currentUser) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.currentUser) {
      return res.status(401).json({ message: "Unauthorized" });
    }

    if (!roles.includes(req.currentUser.role)) {
      return res.status(403).json({ message: "Forbidden" });
    }

    next();
  };
}
