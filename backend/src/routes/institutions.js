import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { allowRoles, attachCurrentUser, ensureAuthenticated, requireRegisteredUser } from "../middleware/auth.js";
import { asyncHandler, AppError } from "../utils/errors.js";

const router = Router();

router.get(
  "/public/list",
  asyncHandler(async (_req, res) => {
    const institutions = await prisma.institution.findMany({
      select: {
        id: true,
        name: true,
        region: true,
      },
      orderBy: {
        name: "asc",
      },
    });

    res.json(institutions);
  })
);

router.get(
  "/:id/summary",
  ensureAuthenticated,
  attachCurrentUser,
  requireRegisteredUser,
  allowRoles("PROGRAMME_MANAGER"),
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

    const totals = institution.batches.flatMap((batch) => batch.sessions.flatMap((session) => session.attendance));
    const present = totals.filter((record) => record.status === "PRESENT").length;

    return res.json({
      institutionId: institution.id,
      institutionName: institution.name,
      batchCount: institution.batches.length,
      attendanceRate: totals.length ? Number(((present / totals.length) * 100).toFixed(1)) : 0,
    });
  })
);

router.get(
  "/mine/overview",
  ensureAuthenticated,
  attachCurrentUser,
  requireRegisteredUser,
  allowRoles("INSTITUTION"),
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
