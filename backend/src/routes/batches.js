import { Role } from "@prisma/client";
import { Router } from "express";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "../config/prisma.js";
import { asyncHandler, AppError } from "../utils/errors.js";

const router = Router();

const createBatchSchema = z.object({
  name: z.string().min(2),
  institutionId: z.string().optional(),
  trainerIds: z.array(z.string()).optional(),
});

const inviteSchema = z.object({
  reusable: z.boolean().default(true),
  usesLeft: z.number().int().positive().optional(),
  expiresAt: z.string().datetime().optional(),
});

const joinSchema = z.object({
  token: z.string().min(8),
});

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const payload = createBatchSchema.parse(req.body);
    const actor = req.currentUser;

    let institutionId = actor.institutionId;
    if (actor.role === Role.INSTITUTION && payload.institutionId && payload.institutionId !== actor.institutionId) {
      throw new AppError(403, "Institution users can only create batches in their own institution.");
    }
    if (actor.role === Role.TRAINER && payload.institutionId && payload.institutionId !== actor.institutionId) {
      throw new AppError(403, "Trainer cannot create batches for another institution.");
    }
    if (payload.institutionId) {
      institutionId = payload.institutionId;
    }
    if (!institutionId) {
      throw new AppError(400, "Batch must belong to an institution.");
    }

    const batch = await prisma.batch.create({
      data: {
        name: payload.name,
        institutionId,
        trainers:
          actor.role === Role.TRAINER || payload.trainerIds?.length
            ? {
                create: (payload.trainerIds?.length ? payload.trainerIds : [actor.id]).map((trainerId) => ({
                  trainerId,
                })),
              }
            : undefined,
      },
      include: {
        trainers: {
          include: { trainer: true },
        },
      },
    });

    res.status(201).json(batch);
  })
);

router.post(
  "/:id/invite",
  asyncHandler(async (req, res) => {
    const payload = inviteSchema.parse(req.body);
    const batch = await prisma.batch.findUnique({
      where: { id: req.params.id },
      include: { trainers: true },
    });

    if (!batch) {
      throw new AppError(404, "Batch not found");
    }

    const actor = req.currentUser;
    const canManage =
      actor.role === Role.INSTITUTION
        ? batch.institutionId === actor.institutionId
        : batch.trainers.some((entry) => entry.trainerId === actor.id);

    if (!canManage) {
      throw new AppError(403, "Forbidden");
    }

    const invite = await prisma.inviteLink.create({
      data: {
        batchId: batch.id,
        token: crypto.randomBytes(18).toString("hex"),
        createdById: actor.id,
        reusable: payload.reusable,
        usesLeft: payload.reusable ? null : payload.usesLeft ?? 1,
        expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
      },
    });

    res.status(201).json({
      inviteId: invite.id,
      token: invite.token,
      joinPath: `/batches/${batch.id}/join`,
    });
  })
);

router.post(
  "/:id/join",
  asyncHandler(async (req, res) => {
    const payload = joinSchema.parse(req.body);
    const actor = req.currentUser;

    const invite = await prisma.inviteLink.findFirst({
      where: {
        batchId: req.params.id,
        token: payload.token,
      },
    });

    if (!invite) {
      throw new AppError(404, "Invite link not found");
    }

    if (invite.expiresAt && invite.expiresAt < new Date()) {
      throw new AppError(400, "Invite link expired");
    }

    if (!invite.reusable && invite.usesLeft !== null && invite.usesLeft <= 0) {
      throw new AppError(400, "Invite link has been exhausted");
    }

    await prisma.batchStudent.upsert({
      where: {
        batchId_studentId: {
          batchId: req.params.id,
          studentId: actor.id,
        },
      },
      create: {
        batchId: req.params.id,
        studentId: actor.id,
      },
      update: {},
    });

    if (!invite.reusable && invite.usesLeft !== null) {
      await prisma.inviteLink.update({
        where: { id: invite.id },
        data: { usesLeft: invite.usesLeft - 1 },
      });
    }

    res.json({ message: "Joined batch successfully" });
  })
);

router.get(
  "/:id/summary",
  asyncHandler(async (req, res) => {
    const actor = req.currentUser;
    const batch = await prisma.batch.findUnique({
      where: { id: req.params.id },
      include: {
        students: { include: { student: true } },
        sessions: {
          include: { attendance: true },
        },
      },
    });

    if (!batch) {
      throw new AppError(404, "Batch not found");
    }

    if (batch.institutionId !== actor.institutionId) {
      throw new AppError(403, "Forbidden");
    }

    const totalRecords = batch.sessions.reduce((sum, session) => sum + session.attendance.length, 0);
    const presentRecords = batch.sessions.reduce(
      (sum, session) => sum + session.attendance.filter((entry) => entry.status === "PRESENT").length,
      0
    );

    res.json({
      batchId: batch.id,
      batchName: batch.name,
      studentCount: batch.students.length,
      sessionCount: batch.sessions.length,
      attendanceRate: totalRecords ? Number(((presentRecords / totalRecords) * 100).toFixed(1)) : 0,
    });
  })
);

router.get(
  "/mine/list",
  asyncHandler(async (req, res) => {
    const actor = req.currentUser;

    if (actor.role === Role.TRAINER) {
      const batches = await prisma.batch.findMany({
        where: { trainers: { some: { trainerId: actor.id } } },
      });
      return res.json(batches);
    }

    if (actor.role === Role.STUDENT) {
      const batches = await prisma.batch.findMany({
        where: { students: { some: { studentId: actor.id } } },
      });
      return res.json(batches);
    }

    const batches = await prisma.batch.findMany({
      where: { institutionId: actor.institutionId ?? undefined },
      include: {
        trainers: { include: { trainer: true } },
      },
    });
    return res.json(batches);
  })
);

export default router;
