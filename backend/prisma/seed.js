import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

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

  const session = await prisma.session.create({
    data: {
      batchId: batch.id,
      trainerId: trainer.id,
      title: "Digital Skills Orientation",
      date: new Date(),
      startTime: "09:00",
      endTime: "11:00",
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
