import { Router } from "express";
import { z } from "zod";
import { AuthedRequest, requireAuth } from "../middleware/auth";
import { asyncHandler } from "../middleware/asyncHandler";
import { prisma } from "../lib/prisma";

const router = Router();

router.get(
  "/",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      include: { skills: true },
    });
    if (!user) {
      res.status(404).json({ error: "User not found" });
      return;
    }

    res.status(200).json({
      id: user.id,
      email: user.email,
      experienceLevel: user.experienceLevel,
      yearsExperience: user.yearsExperience,
      skills: user.skills.map((skill) => skill.name),
    });
  }),
);

const updateSkillsSchema = z.object({
  skills: z.array(z.string().min(1)).max(50),
  experienceLevel: z.enum(["entry", "mid", "senior", "lead"]),
  yearsExperience: z.number().int().min(0).max(60),
});

router.put(
  "/skills",
  requireAuth,
  asyncHandler(async (req: AuthedRequest, res) => {
    const parsed = updateSkillsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.flatten() });
      return;
    }
    const { skills, experienceLevel, yearsExperience } = parsed.data;
    const userId = req.userId as string;

    const uniqueSkills = [...new Set(skills.map((s) => s.trim()).filter(Boolean))];

    const user = await prisma.$transaction(async (tx) => {
      await tx.skill.deleteMany({ where: { userId } });
      await tx.user.update({
        where: { id: userId },
        data: { experienceLevel, yearsExperience },
      });
      if (uniqueSkills.length > 0) {
        await tx.skill.createMany({
          data: uniqueSkills.map((name) => ({ userId, name })),
        });
      }
      return tx.user.findUniqueOrThrow({
        where: { id: userId },
        include: { skills: true },
      });
    });

    res.status(200).json({
      id: user.id,
      email: user.email,
      experienceLevel: user.experienceLevel,
      yearsExperience: user.yearsExperience,
      skills: user.skills.map((skill) => skill.name),
    });
  }),
);

export default router;
