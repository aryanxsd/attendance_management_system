import { Role } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { asyncHandler, AppError } from "../utils/errors.js";
import { isSessionActive } from "../utils/time.js";

const router = Router();

const createSessionSchema = z.object({
  batchId: z.string(),
  title: z.string().min(2),
  date: z.string().date(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
});

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const payload = createSessionSchema.parse(req.body);
    const actor = req.currentUser;

    const batchMembership = await prisma.batchTrainer.findUnique({
      where: {
        batchId_trainerId: {
          batchId: payload.batchId,
          trainerId: actor.id,
        },
      },
    });

    if (!batchMembership) {
      throw new AppError(403, "Trainer is not assigned to this batch.");
    }

    const session = await prisma.session.create({
      data: {
        batchId: payload.batchId,
        trainerId: actor.id,
        title: payload.title,
        date: new Date(`${payload.date}T00:00:00.000Z`),
        startTime: payload.startTime,
        endTime: payload.endTime,
      },
    });

    res.status(201).json(session);
  })
);

router.get(
  "/active/mine",
  asyncHandler(async (req, res) => {
    const actor = req.currentUser;

    const sessions = await prisma.session.findMany({
      where:
        actor.role === Role.STUDENT
          ? {
              batch: {
                students: {
                  some: { studentId: actor.id },
                },
              },
            }
          : actor.role === Role.TRAINER
            ? { trainerId: actor.id }
            : actor.institutionId
              ? { batch: { institutionId: actor.institutionId } }
              : {},
      include: {
        batch: true,
      },
      orderBy: [{ date: "desc" }, { startTime: "asc" }],
      take: 20,
    });

    res.json(sessions.filter((session) => isSessionActive(session)));
  })
);

router.get(
  "/:id/attendance",
  asyncHandler(async (req, res) => {
    const actor = req.currentUser;
    const session = await prisma.session.findUnique({
      where: { id: req.params.id },
      include: {
        batch: true,
        attendance: {
          include: { student: true },
        },
      },
    });

    if (!session) {
      throw new AppError(404, "Session not found");
    }

    if (actor.role === Role.TRAINER && session.trainerId !== actor.id) {
      throw new AppError(403, "Forbidden");
    }

    res.json({
      sessionId: session.id,
      title: session.title,
      batchName: session.batch.name,
      attendance: session.attendance,
    });
  })
);

export default router;
