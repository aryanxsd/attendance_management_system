import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function twoDigit(value) {
  return String(value).padStart(2, "0");
}

function buildActiveSessionWindow(now = new Date()) {
  const start = new Date(now.getTime() - 30 * 60 * 1000);
  const end = new Date(now.getTime() + 60 * 60 * 1000);

  return {
    date: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())),
    startTime: `${twoDigit(start.getUTCHours())}:${twoDigit(start.getUTCMinutes())}`,
    endTime: `${twoDigit(end.getUTCHours())}:${twoDigit(end.getUTCMinutes())}`,
  };
}

async function main() {
  await prisma.attendance.deleteMany();
  await prisma.session.deleteMany();
  await prisma.inviteLink.deleteMany();
  await prisma.batchStudent.deleteMany();
  await prisma.batchTrainer.deleteMany();
  await prisma.batch.deleteMany();
  await prisma.user.deleteMany();
  await prisma.institution.deleteMany();

  const demoPassword = process.env.DEMO_PASSWORD || "SkillBridge123!";
  const passwordHash = await bcrypt.hash(demoPassword, 10);

  const institution = await prisma.institution.create({
    data: {
      name: "Greenfield Skill Centre",
      region: "North Region",
    },
  });

  const trainer = await prisma.user.create({
    data: {
      email: "trainer@skillbridge.local",
      name: "Tara Trainer",
      passwordHash,
      role: "TRAINER",
      institutionId: institution.id,
    },
  });

  const student = await prisma.user.create({
    data: {
      email: "student@skillbridge.local",
      name: "Sam Student",
      passwordHash,
      role: "STUDENT",
      institutionId: institution.id,
    },
  });

  await prisma.user.create({
    data: {
      email: "institution@skillbridge.local",
      name: "Isha Institution",
      passwordHash,
      role: "INSTITUTION",
      institutionId: institution.id,
    },
  });

  await prisma.user.create({
    data: {
      email: "manager@skillbridge.local",
      name: "Priya Programme Manager",
      passwordHash,
      role: "PROGRAMME_MANAGER",
    },
  });

  await prisma.user.create({
    data: {
      email: "monitor@skillbridge.local",
      name: "Mohan Monitoring Officer",
      passwordHash,
      role: "MONITORING_OFFICER",
    },
  });

  const batch = await prisma.batch.create({
    data: {
      name: "Batch A",
      institutionId: institution.id,
    },
  });

  await prisma.batchTrainer.create({
    data: {
      batchId: batch.id,
      trainerId: trainer.id,
    },
  });

  await prisma.batchStudent.create({
    data: {
      batchId: batch.id,
      studentId: student.id,
    },
  });

  const activeWindow = buildActiveSessionWindow();

  const session = await prisma.session.create({
    data: {
      batchId: batch.id,
      trainerId: trainer.id,
      title: "Digital Skills Orientation",
      date: activeWindow.date,
      startTime: activeWindow.startTime,
      endTime: activeWindow.endTime,
    },
  });

  await prisma.attendance.create({
    data: {
      sessionId: session.id,
      studentId: student.id,
      status: "PRESENT",
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
