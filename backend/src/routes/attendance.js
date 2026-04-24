import { Router } from "express";
import { AttendanceStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { asyncHandler, AppError } from "../utils/errors.js";
import { isSessionActive } from "../utils/time.js";

const router = Router();

const markSchema = z.object({
  sessionId: z.string(),
  status: z.nativeEnum(AttendanceStatus),
});

router.post(
  "/mark",
  asyncHandler(async (req, res) => {
    const payload = markSchema.parse(req.body);
    const actor = req.currentUser;

    const session = await prisma.session.findUnique({
      where: { id: payload.sessionId },
      include: {
        batch: {
          include: {
            students: true,
          },
        },
      },
    });

    if (!session) {
      throw new AppError(404, "Session not found");
    }

    const isEnrolled = session.batch.students.some((entry) => entry.studentId === actor.id);
    if (!isEnrolled) {
      throw new AppError(403, "Student is not enrolled in this batch.");
    }

    if (!isSessionActive(session)) {
      throw new AppError(400, "Attendance can only be marked for an active session.");
    }

    const attendance = await prisma.attendance.upsert({
      where: {
        sessionId_studentId: {
          sessionId: payload.sessionId,
          studentId: actor.id,
        },
      },
      create: {
        sessionId: payload.sessionId,
        studentId: actor.id,
        status: payload.status,
      },
      update: {
        status: payload.status,
        markedAt: new Date(),
      },
    });

    res.json(attendance);
  })
);

export default router;
