import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { asyncHandler, AppError } from "../utils/errors.js";

const router = Router();

router.get(
  "/:id/summary",
  asyncHandler(async (req, res) => {
    const actor = req.currentUser;

    const institution = await prisma.institution.findUnique({
      where: { id: req.params.id },
      include: {
        batches: {
          include: {
            sessions: {
              include: { attendance: true },
            },
          },
        },
      },
    });

    if (!institution) {
      throw new AppError(404, "Institution not found");
    }

    if (actor.role === "PROGRAMME_MANAGER" || actor.role === "MONITORING_OFFICER") {
      const totals = institution.batches.flatMap((batch) => batch.sessions.flatMap((session) => session.attendance));
      const present = totals.filter((record) => record.status === "PRESENT").length;

      return res.json({
        institutionId: institution.id,
        institutionName: institution.name,
        batchCount: institution.batches.length,
        attendanceRate: totals.length ? Number(((present / totals.length) * 100).toFixed(1)) : 0,
      });
    }

    throw new AppError(403, "Forbidden");
  })
);

router.get(
  "/mine/overview",
  asyncHandler(async (req, res) => {
    const actor = req.currentUser;

    const institution = await prisma.institution.findUnique({
      where: { id: actor.institutionId },
      include: {
        users: true,
        batches: {
          include: {
            trainers: { include: { trainer: true } },
          },
        },
      },
    });

    if (!institution) {
      throw new AppError(404, "Institution not found");
    }

    res.json(institution);
  })
);

export default router;
