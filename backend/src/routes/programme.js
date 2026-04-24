import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { asyncHandler } from "../utils/errors.js";

const router = Router();

router.get(
  "/summary",
  asyncHandler(async (_req, res) => {
    const institutions = await prisma.institution.findMany({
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

    const summary = institutions.map((institution) => {
      const records = institution.batches.flatMap((batch) => batch.sessions.flatMap((session) => session.attendance));
      const present = records.filter((entry) => entry.status === "PRESENT").length;

      return {
        institutionId: institution.id,
        institutionName: institution.name,
        batchCount: institution.batches.length,
        attendanceRate: records.length ? Number(((present / records.length) * 100).toFixed(1)) : 0,
      };
    });

    res.json({
      institutions: summary,
      institutionCount: summary.length,
      averageAttendanceRate: summary.length
        ? Number((summary.reduce((sum, item) => sum + item.attendanceRate, 0) / summary.length).toFixed(1))
        : 0,
    });
  })
);

export default router;
