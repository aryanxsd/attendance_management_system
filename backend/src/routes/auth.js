import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { attachCurrentUser, ensureAuthenticated } from "../middleware/auth.js";
import { asyncHandler, AppError } from "../utils/errors.js";

const router = Router();

const signUpSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  password: z.string().min(8),
  role: z.nativeEnum(Role),
  institutionName: z.string().min(2).optional(),
  institutionId: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

function createToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: "7d" });
}

router.post(
  "/signup",
  asyncHandler(async (req, res) => {
    const payload = signUpSchema.parse(req.body);

    const existing = await prisma.user.findUnique({
      where: { email: payload.email },
    });

    if (existing) {
      throw new AppError(409, "An account with this email already exists.");
    }

    let institutionId = payload.institutionId || null;

    if ((payload.role === Role.STUDENT || payload.role === Role.TRAINER) && !institutionId) {
      throw new AppError(400, "Students and trainers must select an existing institution.");
    }

    if (payload.role === Role.INSTITUTION) {
      if (!payload.institutionName) {
        throw new AppError(400, "Institution users must provide an institution name.");
      }

      const institution = await prisma.institution.create({
        data: {
          name: payload.institutionName,
        },
      });
      institutionId = institution.id;
    }

    if (payload.role === Role.STUDENT || payload.role === Role.TRAINER) {
      const institution = await prisma.institution.findUnique({
        where: { id: institutionId },
      });

      if (!institution) {
        throw new AppError(400, "Selected institution does not exist.");
      }
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);

    const user = await prisma.user.create({
      data: {
        email: payload.email,
        name: payload.name,
        passwordHash,
        role: payload.role,
        institutionId,
      },
      include: { institution: true },
    });

    res.status(201).json({
      token: createToken(user),
      user: {
        ...user,
        passwordHash: undefined,
      },
    });
  })
);

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const payload = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { email: payload.email },
      include: { institution: true },
    });

    if (!user) {
      throw new AppError(401, "Invalid email or password.");
    }

    const validPassword = await bcrypt.compare(payload.password, user.passwordHash);
    if (!validPassword) {
      throw new AppError(401, "Invalid email or password.");
    }

    res.json({
      token: createToken(user),
      user: {
        ...user,
        passwordHash: undefined,
      },
    });
  })
);

router.get(
  "/me",
  ensureAuthenticated,
  attachCurrentUser,
  asyncHandler(async (req, res) => {
    if (!req.currentUser) {
      throw new AppError(401, "Unauthorized");
    }

    res.json({
      ...req.currentUser,
      passwordHash: undefined,
    });
  })
);

export default router;
